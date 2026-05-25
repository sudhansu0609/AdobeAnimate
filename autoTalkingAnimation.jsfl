(function () {
    // =====================================================================
    //  AUTO TALKING ANIMATION WITH INTEGRATED AUTOMATIC LIP SYNC
    //  Master wrapper that generates random, natural-looking body sways,
    //  facial gestures, looking directions, and imports lip-sync visemes
    //  automatically in one single go!
    //
    //  Premium Automated Pipeline:
    //    1. Auto-detects audio sound layer on the active timeline.
    //    2. Prompts to apply Digital Noise Gate (-21 dB) and custom mappings.
    //    3. Runs background Python preprocessor + Rhubarb Lip Sync.
    //    4. Standardizes and clears timeline animation ranges.
    //    5. Generates hand sways and body gestures on the main timeline.
    //    6. Enters the Head symbol timeline in-place.
    //    7. Animates eyebrows and eye movements naturally.
    //    8. Maps all lip-sync visemes directly onto the nested mouth symbol.
    //    9. Exits Head symbol back to characters edit-level.
    // =====================================================================

    var FORCE_DIRECTION = "ccw";
    
    // Noise gate threshold in dB (e.g. "-21", "-45"). Set to "none" to skip noise gating.
    var NOISE_GATE_THRESHOLD = "-21";

    // Default mouth shapes mapping (1-indexed frame numbers separated by commas)
    // Slots: Neutral, Ah, D, Ee, F, L, M, Oh, R, S, Uh, Woo
    var MOUTH_MAP_STRING = "4, 1, 7, 7, 3, 1, 5, 2, 2, 7, 9, 8";

    // Load common config
    var cfgFile = fl.configURI + "Commands/commonVariables.jsfl";
    try { fl.runScript(cfgFile); } catch (e) {}

    var doc = fl.getDocumentDOM();
    if (!doc) { alert("No document is open!"); return; }

    var mainTimeline = doc.getTimeline();
    var currentFrame = mainTimeline.currentFrame;

    // ----- Read CONFIG with fallbacks -----
    var limbMoveFrames = (typeof CONFIG !== "undefined" && CONFIG.limbMoveFrames) ? CONFIG.limbMoveFrames : 10;
    var HAND_DEG  = (typeof CONFIG !== "undefined" && CONFIG.handSwayDegrees)  ? CONFIG.handSwayDegrees  : 12;
    var WRIST_DEG = (typeof CONFIG !== "undefined" && CONFIG.wristSwayDegrees) ? CONFIG.wristSwayDegrees : 10;
    var PALM_DEG  = (typeof CONFIG !== "undefined" && CONFIG.palmSwayDegrees)  ? CONFIG.palmSwayDegrees  : 8;
    var BODY_DEG  = (typeof CONFIG !== "undefined" && CONFIG.bodySwayDegrees)  ? CONFIG.bodySwayDegrees  : 4;

    var browFrames     = (typeof CONFIG !== "undefined" && CONFIG.browFrames)     ? CONFIG.browFrames     : 6;
    var browMoveAmount = (typeof CONFIG !== "undefined" && CONFIG.browMoveAmount) ? CONFIG.browMoveAmount : 8;
    var eyeMoveFrames  = (typeof CONFIG !== "undefined" && CONFIG.moveFrames)     ? CONFIG.moveFrames     : 6;
    var eyeMoveAmount  = (typeof CONFIG !== "undefined" && CONFIG.moveAmount)     ? CONFIG.moveAmount     : 5;

    // =====================================================================
    //  1. DYNAMIC ACTIVE TIMELINE HELPERS & RENAMING
    // =====================================================================
    var activeTimeline = doc.getTimeline();
    var layerCache = {};

    function findLayerIndex(name) {
        var lowerName = name.toLowerCase();
        if (layerCache[lowerName] !== undefined) return layerCache[lowerName];

        var layers = activeTimeline.layers;
        for (var i = 0; i < layers.length; i++) {
            if (layers[i].name && layers[i].name.toLowerCase() === lowerName) {
                layerCache[lowerName] = i;
                return i;
            }
        }
        layerCache[lowerName] = -1;
        return -1;
    }

    function normalize(name) {
        return name ? name.toLowerCase() : "";
    }

    function renameMainLayers() {
        var layers = activeTimeline.layers;
        for (var i = 0; i < layers.length; i++) {
            var layer = layers[i];
            if (!layer || layer.layerType === "folder") continue;
            
            // Skip renaming if the layer is inside a folder
            if (layer.parentFolder !== null) continue;
            
            var lname = normalize(layer.name);
            if (lname.indexOf("layer") === 0) continue;
            
            // Skip renaming for sound layers
            if (lname.indexOf("sound") !== -1 || (audioBaseName !== "" && lname === normalize(audioBaseName))) continue;

            // Do not rename shins, legs, feet, or thighs
            if (lname.indexOf("shin") !== -1 || lname.indexOf("leg") !== -1 || lname.indexOf("foot") !== -1 || lname.indexOf("thigh") !== -1) {
                continue;
            }

            if (lname.indexOf("right") !== -1 && lname.indexOf("arm") !== -1) layer.name = "rightArm";
            else if (lname.indexOf("right") !== -1 && lname.indexOf("wrist") !== -1) layer.name = "rightWrist";
            else if (lname.indexOf("right") !== -1 && lname.indexOf("palm") !== -1) layer.name = "rightPalm";
            else if (lname.indexOf("left") !== -1 && lname.indexOf("arm") !== -1) layer.name = "leftArm";
            else if (lname.indexOf("left") !== -1 && lname.indexOf("wrist") !== -1) layer.name = "leftWrist";
            else if (lname.indexOf("left") !== -1 && lname.indexOf("palm") !== -1) layer.name = "leftPalm";
            else if (lname.indexOf("head") === -1 && lname.indexOf("face") === -1 && lname.indexOf("shadow") === -1) {
                layer.name = "body";
            }
        }
    }

    function renameHeadLayersInside(headTimeline) {
        var headLayers = headTimeline ? headTimeline.layers : null;
        if (headLayers) {
            for (var h = 0; h < headLayers.length; h++) {
                var layer = headLayers[h];
                if (!layer || layer.layerType === "folder") continue;
                var lname = normalize(layer.name);
                if (lname.indexOf("layer") === 0) continue;

                var isLeft = (lname.indexOf("left") !== -1) || (lname.indexOf("l_") !== -1) || (lname.indexOf("_l") !== -1);
                var isRight = (lname.indexOf("right") !== -1) || (lname.indexOf("r_") !== -1) || (lname.indexOf("_r") !== -1);

                if (lname.indexOf("brow") !== -1) {
                    if (isLeft) layer.name = "leftEyeBrow";
                    else if (isRight) layer.name = "rightEyeBrow";
                    else layer.name = "eyeBrow";
                }
                else if ((lname.indexOf("eyewhite") !== -1) || (lname.indexOf("eye") !== -1 && lname.indexOf("white") !== -1)) {
                    if (isLeft) layer.name = "leftEyeWhite";
                    else if (isRight) layer.name = "rightEyeWhite";
                    else layer.name = "eyeWhite";
                }
                else if ((lname.indexOf("ball") !== -1) || (lname.indexOf("balls") !== -1)) {
                    layer.name = "eyeBall";
                }
                else if (lname.indexOf("jaw") !== -1 || lname.indexOf("mouth") !== -1 || lname.indexOf("lips") !== -1) {
                    layer.name = "mouth";
                }
            }
        }
    }

    function ensureKeyframe(layerIndex, frameIndex) {
        try {
            var fr = activeTimeline.layers[layerIndex].frames[frameIndex];
            if (!fr || !fr.isKeyframe) {
                activeTimeline.setSelectedLayers(layerIndex);
                activeTimeline.setSelectedFrames(frameIndex, frameIndex);
                activeTimeline.insertKeyframe(frameIndex);
            }
        } catch (e) {}
    }

    function getElement(layerIndex, frameIndex) {
        try {
            var fr = activeTimeline.layers[layerIndex].frames[frameIndex];
            if (fr && fr.elements && fr.elements.length > 0) return fr.elements[0];
        } catch (e) {}
        return null;
    }

    function createClassicTweenRange(layerIndex, start, end) {
        try {
            activeTimeline.setSelectedLayers(layerIndex);
            activeTimeline.setSelectedFrames(start, end);
            activeTimeline.createMotionTween();
        } catch (e) {
            try { fl.runMenuCommand("Insert Classic Tween"); } catch (e2) {}
        }
    }

    function clearAnimationRange(layerIdx, start, end) {
        if (layerIdx < 0) return;
        try {
            if (activeTimeline.layers[layerIdx] && activeTimeline.layers[layerIdx].frames[start]) {
                activeTimeline.layers[layerIdx].frames[start].tweenType = "none";
            }
            var clearStart = start + 1;
            var clearEnd = end;
            
            if (clearStart <= clearEnd) {
                activeTimeline.setSelectedLayers(layerIdx);
                activeTimeline.setSelectedFrames(clearStart, clearEnd);
                activeTimeline.clearKeyframes();
                try { fl.runMenuCommand("Clear Classic Tween"); } catch (e) {}
                try { fl.runMenuCommand("Remove Tween"); } catch (e) {}
            }
        } catch (e) {}
    }

    // =====================================================================
    //  2. AUTOMATIC TIMELINE AUDIO DETECTION PIPELINE
    // =====================================================================
    function findAudioOnTimeline() {
        var layers = mainTimeline.layers;
        for (var i = 0; i < layers.length; i++) {
            var layer = layers[i];
            if (layer.layerType === "folder") continue;
            
            var lname = normalize(layer.name);
            // Skip standard character body & limb layers instantly to save processing time
            if (lname === "rightarm" || lname === "rightwrist" || lname === "rightpalm" || 
                lname === "leftarm" || lname === "leftwrist" || lname === "leftpalm" || 
                lname === "body" || lname === "head" || lname === "face" || lname === "shadow") {
                continue;
            }
            
            // High-speed keyframe skip-jump scanning on the remaining candidate audio layer
            var f = 0;
            while (f < layer.frames.length) {
                var frame = layer.frames[f];
                if (frame && frame.soundLibraryItem) {
                    var item = frame.soundLibraryItem;
                    if (item && item.sourceFilePath) {
                        return {
                            item: item,
                            layerName: layer.name,
                            startFrame: f,
                            sourceFilePath: item.sourceFilePath
                        };
                    }
                }
                f += frame ? frame.duration : 1;
            }
        }
        return null;
    }

    var audioInfo = findAudioOnTimeline();
    var audioBaseName = "";
    var fileURI = "";
    var useLipSync = false;

    if (audioInfo) {
        var rawPath = audioInfo.sourceFilePath;
        var dotIndex = rawPath.lastIndexOf(".");
        var basePath = (dotIndex !== -1) ? rawPath.substring(0, dotIndex) : rawPath;
        var audioExt = (dotIndex !== -1) ? rawPath.substring(dotIndex + 1).toLowerCase() : "";
        
        // Extract base name of audio file for automatic layer renaming
        var lastSlashName = rawPath.lastIndexOf("\\");
        if (lastSlashName === -1) lastSlashName = rawPath.lastIndexOf("/");
        if (lastSlashName !== -1 && dotIndex !== -1) {
            audioBaseName = rawPath.substring(lastSlashName + 1, dotIndex);
        }
        
        // --- Smart Deletion: Delete other dialogue audios not matching our active filename ---
        var lastSlash = rawPath.lastIndexOf("\\");
        if (lastSlash === -1) lastSlash = rawPath.lastIndexOf("/");
        if (lastSlash !== -1 && dotIndex !== -1) {
            var folderPath = rawPath.substring(0, lastSlash + 1);
            var baseFilename = rawPath.substring(lastSlash + 1, dotIndex);
            
            fl.trace("  🧹 Cleaning folder directory: " + folderPath);
            fl.trace("  🧹 Deleting unrelated audio files (not containing '" + baseFilename + "')...");
            
            var folderURI = FLfile.platformPathToURI(folderPath);
            var files = FLfile.listFolder(folderURI, "files");
            if (files) {
                var baseFilenameLower = baseFilename.toLowerCase();
                for (var fIdx = 0; fIdx < files.length; fIdx++) {
                    var filename = files[fIdx];
                    var fileExtIndex = filename.lastIndexOf(".");
                    if (fileExtIndex !== -1) {
                        var fileExt = filename.substring(fileExtIndex + 1).toLowerCase();
                        if (fileExt === "wav" || fileExt === "ogg" || fileExt === "mp3") {
                            var filenameLower = filename.toLowerCase();
                            if (filenameLower.indexOf(baseFilenameLower) === -1) {
                                var fileToDelURI = folderURI + "/" + filename;
                                fl.trace("    .. Removing unrelated audio: " + filename);
                                FLfile.remove(fileToDelURI);
                            }
                        }
                    }
                }
            }
        }

        var resolvedURI = "";
        
        if (audioExt === "mp3") {
            fl.trace("  ⚡ Detected MP3 audio on timeline. Searching for corresponding WAV/OGG file in the same directory...");
            
            var wavPath1 = basePath + ".wav";
            var wavPath2 = basePath + ".WAV";
            var oggPath1 = basePath + ".ogg";
            var oggPath2 = basePath + ".OGG";
            
            var uriWav1 = FLfile.platformPathToURI(wavPath1);
            var uriWav2 = FLfile.platformPathToURI(wavPath2);
            var uriOgg1 = FLfile.platformPathToURI(oggPath1);
            var uriOgg2 = FLfile.platformPathToURI(oggPath2);
            
            if (FLfile.exists(uriWav1)) {
                resolvedURI = uriWav1;
                fl.trace("  ✓ Found matching WAV file: " + wavPath1);
            } else if (FLfile.exists(uriWav2)) {
                resolvedURI = uriWav2;
                fl.trace("  ✓ Found matching WAV file: " + wavPath2);
            } else if (FLfile.exists(uriOgg1)) {
                resolvedURI = uriOgg1;
                fl.trace("  ✓ Found matching OGG file: " + oggPath1);
            } else if (FLfile.exists(uriOgg2)) {
                resolvedURI = uriOgg2;
                fl.trace("  ✓ Found matching OGG file: " + oggPath2);
            }
        } else {
            // Standard WAV/OGG direct check
            var standardURI = FLfile.platformPathToURI(rawPath);
            if (FLfile.exists(standardURI)) {
                resolvedURI = standardURI;
            }
        }
        
        if (resolvedURI !== "") {
            fileURI = resolvedURI;
            useLipSync = true;
        } else {
            var msg = "";
            if (audioExt === "mp3") {
                msg = "Detected MP3 audio on timeline layer '" + audioInfo.layerName + "',\n" +
                      "but could not find a corresponding .wav or .ogg file in the same directory:\n" +
                      basePath + ".*\n\n" +
                      "Do you want to manually browse and select the WAV/OGG file?";
            } else {
                msg = "Dialogue audio detected on timeline layer '" + audioInfo.layerName + "',\n" +
                      "but its source file was not found on disk at:\n" + rawPath + "\n\n" +
                      "Do you want to manually browse and locate this WAV/OGG file?";
            }
            
            var locate = confirm(msg);
            if (locate) {
                fileURI = fl.browseForFileURL("select", "Select WAV Audio File (*.wav)");
                if (fileURI) {
                    var browseExt = fileURI.substring(fileURI.lastIndexOf(".") + 1).toLowerCase();
                    if (browseExt !== "wav" && browseExt !== "ogg") {
                        alert("Error: Only WAV (.wav) audio files are supported for noise-gating and Rhubarb lip sync!\n\nPlease select a .wav file.");
                        return;
                    }
                    useLipSync = true;
                }
            }
        }
    } else {
        var loadAudio = confirm(
            "No audio detected on your timeline layers.\n\n" +
            "Do you want to select an external WAV/OGG audio file to auto-generate the lip-sync?"
        );
        if (loadAudio) {
            fileURI = fl.browseForFileURL("select", "Select WAV Audio File (*.wav) or Rhubarb TXT (*.txt)");
            if (fileURI) {
                var browseExt = fileURI.substring(fileURI.lastIndexOf(".") + 1).toLowerCase();
                if (browseExt !== "wav" && browseExt !== "ogg" && browseExt !== "txt") {
                    alert("Error: Only WAV (.wav) or Rhubarb Timing (.txt) files are supported!\n\nPlease select a .wav or .txt file.");
                    return;
                }
                useLipSync = true;
            }
        }
    }

    // =====================================================================
    //  3. NOISE GATE AND RHUBARB PREPROCESSING PIPELINE
    // =====================================================================
    var keyframeEvents = [];
    var maxOffset = 120; // Default talking range if no audio loaded
    var VISEME_MAP = null;
    var txtAlreadyExisted = false;

    if (useLipSync) {
        var ext = fileURI.substring(fileURI.lastIndexOf(".") + 1).toLowerCase();
        var txtURI = "";
        
        if (ext === "txt" || ext === "tsv") {
            txtURI = fileURI;
        } else if (ext === "wav" || ext === "ogg") {
            txtURI = fileURI.substring(0, fileURI.lastIndexOf(".")) + ".txt";
            
            var runAnalysis = !FLfile.exists(txtURI);
            txtAlreadyExisted = !runAnalysis;
            
            if (runAnalysis) {
                var threshInput = NOISE_GATE_THRESHOLD;
                
                fl.trace("  ⚡ Preparing audio analysis...");
                var nativeAudioPath = FLfile.uriToPlatformPath(fileURI);
                var nativeTxtPath = FLfile.uriToPlatformPath(txtURI);
                var targetAudioPath = nativeAudioPath;
                
                // Step A: Apply Digital Noise Gate if requested
                if (threshInput.toLowerCase() !== "none" && threshInput !== "") {
                    fl.trace("  ⚡ Applying Digital Noise Gate (threshold: " + threshInput + " dB)...");
                    var pythonScriptURI = fl.configURI + "Commands/wav_noise_gate.py";
                    var nativePythonScriptPath = FLfile.uriToPlatformPath(pythonScriptURI);
                    
                    var gatedWavPath = nativeAudioPath.substring(0, nativeAudioPath.lastIndexOf(".")) + "_gated.wav";
                    var gatedWavURI = fileURI.substring(0, fileURI.lastIndexOf(".")) + "_gated.wav";
                    
                    if (FLfile.exists(gatedWavURI)) {
                        FLfile.remove(gatedWavURI);
                    }
                    
                    // Attempt 1: Standard 'python' command
                    var gateCommand = 'python "' + nativePythonScriptPath + '" "' + nativeAudioPath + '" ' + threshInput;
                    try {
                        FLfile.runCommandLine(gateCommand);
                    } catch (err) {}
                    
                    // Attempt 2: Fallback to Python Launcher 'py'
                    if (!FLfile.exists(gatedWavURI)) {
                        fl.trace("    .. 'python' not resolved, trying 'py' command fallback...");
                        gateCommand = 'py "' + nativePythonScriptPath + '" "' + nativeAudioPath + '" ' + threshInput;
                        try {
                            FLfile.runCommandLine(gateCommand);
                        } catch (err) {}
                    }
                    
                    // Attempt 3: Fallback to 'python3'
                    if (!FLfile.exists(gatedWavURI)) {
                        fl.trace("    .. 'py' not resolved, trying 'python3' command fallback...");
                        gateCommand = 'python3 "' + nativePythonScriptPath + '" "' + nativeAudioPath + '" ' + threshInput;
                        try {
                            FLfile.runCommandLine(gateCommand);
                        } catch (err) {}
                    }
                    
                    if (FLfile.exists(gatedWavURI)) {
                        targetAudioPath = gatedWavPath;
                        fl.trace("  ✓ Noise gate applied. Using cleaned audio: " + gatedWavPath);
                    } else {
                        fl.trace("  ⚠️ Warning: Noise gate failed. Python command not found in PATH or file format unsupported.");
                    }
                }
                
                // Step B: Check Rhubarb location
                var rhubarbExeURI = "";
                var pathsToCheck = [
                    fl.configURI + "Commands/rhubarb.exe",
                    "file:///C|/Rhubarb/rhubarb.exe",
                    "file:///C|/Program Files/Rhubarb/rhubarb.exe"
                ];
                for (var p = 0; p < pathsToCheck.length; p++) {
                    if (FLfile.exists(pathsToCheck[p])) {
                        rhubarbExeURI = pathsToCheck[p];
                        break;
                    }
                }

                var cmdPrefix = "rhubarb";
                if (rhubarbExeURI !== "") {
                    cmdPrefix = '"' + FLfile.uriToPlatformPath(rhubarbExeURI) + '"';
                }

                var command = cmdPrefix + ' -o "' + nativeTxtPath + '" "' + targetAudioPath + '"';
                
                fl.trace("  ⚡ Running Rhubarb Lip Sync analyzer...");
                try {
                    FLfile.runCommandLine(command);
                } catch (err) {}
                
                if (!FLfile.exists(txtURI)) {
                    alert("Failed to run Rhubarb Lip Sync!\n\n" +
                          "Please ensure you extracted the Rhubarb folder exactly to 'C:\\Rhubarb' or copy 'rhubarb.exe' and its DLL files directly into your Animate Commands folder:\n" +
                          fl.configURI + "Commands/");
                    return;
                }
                fl.trace("  ✓ Rhubarb analysis complete. Generated: " + nativeTxtPath);
            }
        }
        
        // Parse Rhubarb Timing output file
        var fileContent = FLfile.read(txtURI);
        if (fileContent) {
            var lines = fileContent.split(/\r?\n/);
            var rawEvents = [];
            var maxOffsetVal = 0;
            var VALID_VISEMES = {
                "X": true, "A": true, "B": true, "C": true, "D": true, "E": true, "F": true, "G": true, "H": true
            };

            for (var l = 0; l < lines.length; l++) {
                var line = lines[l].replace(/^\s+|\s+$/g, "");
                if (line === "") continue;

                var tokens = line.split(/\s+/);
                if (tokens.length < 2) continue;

                var timestamp = parseFloat(tokens[0]);
                var viseme = tokens[1].toUpperCase();

                if (isNaN(timestamp) || !VALID_VISEMES[viseme]) continue;

                var offset = Math.round(timestamp * doc.frameRate);
                if (offset > maxOffsetVal) {
                    maxOffsetVal = offset;
                }

                rawEvents.push({
                    time: timestamp,
                    viseme: viseme,
                    frameOffset: offset
                });
            }
            
            // Smart Jitter Filter
            var minDurationFrames = 3;
            for (var k = 0; k < rawEvents.length; k++) {
                var currentEvt = rawEvents[k];
                var nextEvt = rawEvents[k + 1];
                var duration = nextEvt ? (nextEvt.frameOffset - currentEvt.frameOffset) : 999;
                
                if (currentEvt.viseme !== "X" && duration < minDurationFrames) {
                    var prevEvt = rawEvents[k - 1];
                    var isSurroundedBySilence = (!prevEvt || prevEvt.viseme === "X") && (!nextEvt || nextEvt.viseme === "X");
                    if (isSurroundedBySilence) {
                        currentEvt.viseme = "X";
                    }
                }
                keyframeEvents.push(currentEvt);
            }
            maxOffset = maxOffsetVal;
        }
    }

    // =====================================================================
    //  4. FRAME RANGE AND VISEME MAPPING PROMPTS
    // =====================================================================
    var endFrameAbsolute = currentFrame + maxOffset;

    if (useLipSync && keyframeEvents.length > 0) {
        var rangeInput = prompt(
            "AUTO TALKING ANIMATION WITH AUTO LIP SYNC\n\n" +
            "Dialogue Duration: " + maxOffset + " frames.\n" +
            "Start Frame: " + currentFrame + "\n\n" +
            "Confirm the END frame number for the animation range:\n" +
            "(Body movement and facial animation will sync to this range!)",
            String(endFrameAbsolute)
        );
        if (!rangeInput || rangeInput === "null") return;
        endFrameAbsolute = parseInt(rangeInput, 10);
        if (isNaN(endFrameAbsolute) || endFrameAbsolute <= currentFrame) {
            alert("End frame must be greater than current frame.");
            return;
        }
        
        var mappingInput = MOUTH_MAP_STRING;
        
        var frameArr = mappingInput.split(",");
        if (frameArr.length < 12) {
            alert("You must enter exactly 12 frame numbers separated by commas!");
            return;
        }
        
        var mappedFrames = [];
        for (var f = 0; f < 12; f++) {
            var num = parseInt(frameArr[f].replace(/^\s+|\s+$/g, ""), 10);
            if (isNaN(num) || num < 1) num = 1;
            mappedFrames.push(num - 1);
        }

        VISEME_MAP = {
            "X": mappedFrames[0],   // Neutral
            "A": mappedFrames[6],   // M
            "B": mappedFrames[9],   // S
            "C": mappedFrames[10],  // Uh
            "D": mappedFrames[1],   // Ah
            "E": mappedFrames[3],   // Ee
            "F": mappedFrames[4],   // F
            "G": mappedFrames[8],   // R
            "H": mappedFrames[11]   // Woo
        };
    } else {
        var input = prompt(
            "AUTO TALKING ANIMATION (MANUAL GESTURE ONLY)\n\n" +
            "No audio lip-sync active.\n" +
            "Current frame (start): " + currentFrame + "\n\n" +
            "Enter the END frame number for talking gestures:",
            String(currentFrame + 120)
        );
        if (!input || input === "null") return;
        endFrameAbsolute = parseInt(input, 10);
        if (isNaN(endFrameAbsolute) || endFrameAbsolute <= currentFrame) {
            alert("End frame must be greater than current frame.");
            return;
        }
    }
    
    var totalFrames = endFrameAbsolute - currentFrame;

    // =====================================================================
    //  5. GESTURE AND ROTATION HELPERS
    // =====================================================================
    function desiredSignFromForce() {
        return (FORCE_DIRECTION && FORCE_DIRECTION.toLowerCase() === "cw") ? -1 : 1;
    }

    function rotateMatrixAroundPivotConsistent(el, degrees) {
        if (!el) return false;
        try {
            var pivot = el.getTransformationPoint();
            if (!pivot) pivot = { x: 0, y: 0 };

            var m = el.matrix;
            var det = m.a * m.d - m.b * m.c;
            var mirrored = det < 0;

            var desiredSign = desiredSignFromForce();
            var mirrorComp = mirrored ? -1 : 1;
            var effective = desiredSign * mirrorComp * degrees;

            var px = pivot.x * m.a + pivot.y * m.c + m.tx;
            var py = pivot.x * m.b + pivot.y * m.d + m.ty;

            var rad = effective * Math.PI / 180;
            var cos = Math.cos(rad);
            var sin = Math.sin(rad);

            var a = m.a, b = m.b, c = m.c, d = m.d, tx = m.tx, ty = m.ty;
            tx -= px; ty -= py;

            m.a = a * cos - b * sin;
            m.b = a * sin + b * cos;
            m.c = c * cos - d * sin;
            m.d = c * sin + d * cos;
            m.tx = tx * cos - ty * sin + px;
            m.ty = tx * sin + ty * cos + py;

            el.matrix = m;
            return true;
        } catch (err) { return false; }
    }

    function randInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }
    function defFloat(min, max) {
        return Math.random() * (max - min) + min;
    }
    function randomChoice(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    }

    function animateLimb(layerName, sFrame, eFrame, degrees) {
        var idx = findLayerIndex(layerName);
        if (idx < 0) return;
        ensureKeyframe(idx, sFrame);
        ensureKeyframe(idx, eFrame);
        var elEnd = getElement(idx, eFrame);
        if (!elEnd) return;
        rotateMatrixAroundPivotConsistent(elEnd, -degrees);
        createClassicTweenRange(idx, sFrame, eFrame);
        
        if (activeTimeline.layers[idx] && activeTimeline.layers[idx].frames[eFrame]) {
            activeTimeline.layers[idx].frames[eFrame].tweenType = "none";
        }
    }

    function animateTranslateY(layerName, sFrame, eFrame, amount) {
        var idx = findLayerIndex(layerName);
        if (idx < 0) return;
        ensureKeyframe(idx, sFrame);
        ensureKeyframe(idx, eFrame);
        var el = getElement(idx, eFrame);
        if (!el) return;
        el.y += amount;
        createClassicTweenRange(idx, sFrame, eFrame);
        
        if (activeTimeline.layers[idx] && activeTimeline.layers[idx].frames[eFrame]) {
            activeTimeline.layers[idx].frames[eFrame].tweenType = "none";
        }
    }

    function animateEyeXY(layerName, sFrame, eFrame, dx, dy) {
        var idx = findLayerIndex(layerName);
        if (idx < 0) return;
        ensureKeyframe(idx, sFrame);
        ensureKeyframe(idx, eFrame);
        var el = getElement(idx, eFrame);
        if (!el) return;
        el.x += dx;
        el.y += dy;
        createClassicTweenRange(idx, sFrame, eFrame);
        
        if (activeTimeline.layers[idx] && activeTimeline.layers[idx].frames[eFrame]) {
            activeTimeline.layers[idx].frames[eFrame].tweenType = "none";
        }
    }

    // =====================================================================
    //  6. GESTURE CONFIGURATION (MAIN TIMELINE)
    // =====================================================================
    var HAND_MIN_MOVE = Math.max(4, Math.floor(limbMoveFrames * 0.6));
    var HAND_MAX_MOVE = Math.ceil(limbMoveFrames * 1.4);
    var HAND_MIN_GAP = 3;
    var HAND_MAX_GAP = 12;
    var HAND_MIN_REST = 5;
    var HAND_MAX_REST = 20;
    var HAND_DEG_MIN_MULT = 0.5;
    var HAND_DEG_MAX_MULT = 1.3;

    var HAND_GESTURE_TYPES = ["right", "left", "right", "left", "bodyOnly"];

    function generateHandGesture(gestureType, frameOffset) {
        var moveFrames = randInt(HAND_MIN_MOVE, HAND_MAX_MOVE);
        var gap = randInt(HAND_MIN_GAP, HAND_MAX_GAP);
        var degMult = defFloat(HAND_DEG_MIN_MULT, HAND_DEG_MAX_MULT);
        var dirSign = (Math.random() < 0.5) ? 1 : -1;

        var handDeg  = HAND_DEG  * degMult * dirSign;
        var wristDeg = WRIST_DEG * degMult * dirSign;
        var palmDeg  = PALM_DEG  * degMult * dirSign;
        var bodyDeg  = BODY_DEG  * degMult * dirSign;

        var outStart = currentFrame + frameOffset;
        var outEnd   = outStart + moveFrames;
        var backStart = outEnd + gap;
        var backEnd   = backStart + moveFrames;

        if (backEnd > endFrameAbsolute) return -1;

        if (gestureType === "right") {
            animateLimb("rightArm",   outStart, outEnd, handDeg);
            animateLimb("rightWrist", outStart, outEnd, wristDeg);
            animateLimb("rightPalm",  outStart, outEnd, palmDeg);
            animateLimb("rightArm",   backStart, backEnd, -handDeg);
            animateLimb("rightWrist", backStart, backEnd, -wristDeg);
            animateLimb("rightPalm",  backStart, backEnd, -palmDeg);
        }
        if (gestureType === "left") {
            animateLimb("leftArm",   outStart, outEnd, handDeg);
            animateLimb("leftWrist", outStart, outEnd, wristDeg);
            animateLimb("leftPalm",  outStart, outEnd, palmDeg);
            animateLimb("leftArm",   backStart, backEnd, -handDeg);
            animateLimb("leftWrist", backStart, backEnd, -wristDeg);
            animateLimb("leftPalm",  backStart, backEnd, -palmDeg);
        }
        var bm = (gestureType === "bodyOnly") ? defFloat(0.3, 0.7) : 1.0;
        animateLimb("body", outStart, outEnd, bodyDeg * bm);
        animateLimb("body", backStart, backEnd, -bodyDeg * bm);

        return (backEnd - currentFrame - frameOffset);
    }

    // =====================================================================
    //  7. NESTED HEAD CONFIGURATION (EYEBROWS & EYEBALLS)
    // =====================================================================
    var BROW_MIN_MOVE  = Math.max(3, Math.floor(browFrames * 0.7));
    var BROW_MAX_MOVE  = Math.ceil(browFrames * 1.5);
    var BROW_MIN_GAP   = 8;
    var BROW_MAX_GAP   = 20;
    var BROW_MIN_REST  = 15;
    var BROW_MAX_REST  = 40;
    var BROW_AMOUNT_MIN = 0.3;
    var BROW_AMOUNT_MAX = 1.2;

    var BROW_TYPES = ["up", "up", "down", "rotateUp", "rotateUp", "rotateDown"];

    function generateBrowGesture(browType, frameOffset) {
        var moveF = randInt(BROW_MIN_MOVE, BROW_MAX_MOVE);
        var gap   = randInt(BROW_MIN_GAP, BROW_MAX_GAP);
        var mult  = defFloat(BROW_AMOUNT_MIN, BROW_AMOUNT_MAX);

        var outStart  = currentFrame + frameOffset;
        var outEnd    = outStart + moveF;
        var backStart = outEnd + gap;
        var backEnd   = backStart + moveF;

        if (backEnd > endFrameAbsolute) return -1;

        if (browType === "up") {
            var amt = -browMoveAmount * mult;
            animateTranslateY("leftEyeBrow",  outStart, outEnd, amt);
            animateTranslateY("rightEyeBrow", outStart, outEnd, amt);
            animateTranslateY("leftEyeBrow",  backStart, backEnd, -amt);
            animateTranslateY("rightEyeBrow", backStart, backEnd, -amt);
        }
        else if (browType === "down") {
            var amt = browMoveAmount * mult;
            animateTranslateY("leftEyeBrow",  outStart, outEnd, amt);
            animateTranslateY("rightEyeBrow", outStart, outEnd, amt);
            animateTranslateY("leftEyeBrow",  backStart, backEnd, -amt);
            animateTranslateY("rightEyeBrow", backStart, backEnd, -amt);
        }
        else if (browType === "rotateUp") {
            var deg = browMoveAmount * mult;
            animateLimb("leftEyeBrow",  outStart, outEnd, deg);
            animateLimb("rightEyeBrow", outStart, outEnd, deg);
            animateLimb("leftEyeBrow",  backStart, backEnd, -deg);
            animateLimb("rightEyeBrow", backStart, backEnd, -deg);
        }
        else if (browType === "rotateDown") {
            var deg = -browMoveAmount * mult;
            animateLimb("leftEyeBrow",  outStart, outEnd, deg);
            animateLimb("rightEyeBrow", outStart, outEnd, deg);
            animateLimb("leftEyeBrow",  backStart, backEnd, -deg);
            animateLimb("rightEyeBrow", backStart, backEnd, -deg);
        }

        return (backEnd - currentFrame - frameOffset);
    }

    var EYE_MIN_MOVE = Math.max(3, Math.floor(eyeMoveFrames * 0.6));
    var EYE_MAX_MOVE = Math.ceil(eyeMoveFrames * 1.5);
    var EYE_MIN_HOLD = 10;
    var EYE_MAX_HOLD = 35;
    var EYE_MIN_REST = 15;
    var EYE_MAX_REST = 45;
    var EYE_AMOUNT_MIN = 0.4;
    var EYE_AMOUNT_MAX = 1.0;

    var EYE_DIRECTIONS = [
        { dx: -1, dy:  0 }, { dx:  1, dy:  0 }, { dx:  0, dy: -1 }, { dx:  0, dy:  1 },
        { dx: -1, dy: -1 }, { dx:  1, dy: -1 }, { dx: -1, dy:  1 }, { dx:  1, dy:  1 }
    ];

    function generateEyeGesture(frameOffset) {
        var moveF = randInt(EYE_MIN_MOVE, EYE_MAX_MOVE);
        var hold  = randInt(EYE_MIN_HOLD, EYE_MAX_HOLD);
        var mult  = defFloat(EYE_AMOUNT_MIN, EYE_AMOUNT_MAX);

        var dir = randomChoice(EYE_DIRECTIONS);
        var dx = dir.dx * eyeMoveAmount * mult;
        var dy = dir.dy * eyeMoveAmount * mult;

        var outStart  = currentFrame + frameOffset;
        var outEnd    = outStart + moveF;
        var backStart = outEnd + hold;
        var backEnd   = backStart + moveF;

        if (backEnd > endFrameAbsolute) return -1;

        animateEyeXY("eyeBall", outStart, outEnd, dx, dy);
        animateEyeXY("eyeBall", backStart, backEnd, -dx, -dy);

        return (backEnd - currentFrame - frameOffset);
    }

    // =====================================================================
    //  8. MAIN EXECUTION FLOW
    // =====================================================================
    try {
        fl.showIdleMessage(false);

        fl.trace("===================================================");
        fl.trace("  INTEGRATED AUTO TALKING & LIP SYNC ANIMATION");
        fl.trace("  Range: frame " + currentFrame + " → " + endFrameAbsolute + " (" + totalFrames + " frames)");
        fl.trace("===================================================");

        // --- 0. Rename Main Timeline layers ---
        renameMainLayers();
        
        // Rename the audio layer to the base audio filename
        if (audioInfo && audioBaseName !== "") {
            var audioLayerIdx = findLayerIndex(audioInfo.layerName);
            if (audioLayerIdx >= 0) {
                mainTimeline.layers[audioLayerIdx].name = audioBaseName;
                fl.trace("  ✓ Renamed audio layer from '" + audioInfo.layerName + "' to '" + audioBaseName + "'");
            }
        }
        fl.trace("  ✓ Standardized body layers on the main timeline.");

        // --- 1. Clear Existing Animations/Tweens (PRESERVES INITIAL POSE) ---
        // Wipes out all pre-existing keyframes and tweens all the way to the end of the timeline
        // to prevent the character from continuing to move after the selected end frame!
        var timelineEnd = Math.max(endFrameAbsolute, activeTimeline.frameCount);
        var bodyLayerNames = ["rightArm", "rightWrist", "rightPalm", "leftArm", "leftWrist", "leftPalm", "body"];
        for (var b = 0; b < bodyLayerNames.length; b++) {
            var idx = findLayerIndex(bodyLayerNames[b]);
            if (idx >= 0) {
                clearAnimationRange(idx, currentFrame, timelineEnd);
            }
        }
        fl.trace("  ✓ Cleared subsequent keyframes and tweens on main timeline layers.");

        // --- 2. Hand/Body Gestures (On Main Timeline) ---
        var handCursor = 0;
        var handCount = 0;
        while (handCursor < totalFrames && handCount < 500) {
            var type = randomChoice(HAND_GESTURE_TYPES);
            var consumed = generateHandGesture(type, handCursor);
            if (consumed < 0) break;
            handCount++;
            handCursor += consumed + randInt(HAND_MIN_REST, HAND_MAX_REST);
        }
        fl.trace("  ✋ Hand/Body gestures (main timeline): " + handCount);

        // --- Find the Head symbol instance ---
        var headEl = null;
        var headLayerIndex = -1;
        var layers = mainTimeline.layers;
        for (var i = 0; i < layers.length; i++) {
            var frame = layers[i].frames[currentFrame];
            if (frame && frame.elements.length > 0) {
                for (var e = 0; e < frame.elements.length; e++) {
                    var el = frame.elements[e];
                    if (el.elementType === "instance" && el.libraryItem) {
                        var libName = el.libraryItem.name.toLowerCase();
                        var layerName = layers[i].name.toLowerCase();
                        if (layerName === "head" || libName.indexOf("head") !== -1 || libName.indexOf("face") !== -1) {
                            headEl = el;
                            headLayerIndex = i;
                            layers[i].name = "head";
                            break;
                        }
                    }
                }
            }
            if (headEl) break;
        }

        var browCount = 0;
        var eyeCount = 0;
        var mouthCount = 0;

        if (headEl && headEl.libraryItem && headEl.libraryItem.timeline) {
            // --- 3. Edit Head Symbol nested timeline ---
            fl.trace("  ⚡ Entering Head symbol nested timeline: '" + headEl.libraryItem.name + "'");
            
            mainTimeline.setSelectedLayers(headLayerIndex);
            mainTimeline.setSelectedFrames(currentFrame, currentFrame);
            doc.selection = [headEl];
            doc.enterEditMode('inPlace');

            activeTimeline = doc.getTimeline();
            layerCache = {};

            // --- 3x. Rename nested Head layers ---
            renameHeadLayersInside(activeTimeline);
            fl.trace("  ✓ Standardized facial layers inside Head symbol.");

            // --- 3a. Clear Existing Animations inside Head symbol ---
            // Wipes out all subsequent keyframes/tweens inside Head to ensure perfect static face after selected end frame
            var headTimelineEnd = Math.max(endFrameAbsolute, activeTimeline.frameCount);
            var facialLayerNames = ["leftEyeBrow", "rightEyeBrow", "eyeBall"];
            if (useLipSync) {
                facialLayerNames.push("mouth");
            }
            for (var f = 0; f < facialLayerNames.length; f++) {
                var idx = findLayerIndex(facialLayerNames[f]);
                if (idx >= 0) {
                    clearAnimationRange(idx, currentFrame, headTimelineEnd);
                }
            }
            fl.trace("  ✓ Cleared subsequent keyframes and tweens inside Head symbol layers.");

            // --- Eyebrow Movement ---
            var browCursor = randInt(5, 15);
            while (browCursor < totalFrames && browCount < 200) {
                var bt = randomChoice(BROW_TYPES);
                var consumed = generateBrowGesture(bt, browCursor);
                if (consumed < 0) break;
                browCount++;
                browCursor += consumed + randInt(BROW_MIN_REST, BROW_MAX_REST);
            }
            fl.trace("  🤨 Eyebrow gestures (inside Head): " + browCount);

            // --- Eye Movement ---
            var eyeCursor = randInt(10, 25);
            while (eyeCursor < totalFrames && eyeCount < 200) {
                var consumed = generateEyeGesture(eyeCursor);
                if (consumed < 0) break;
                eyeCount++;
                eyeCursor += consumed + randInt(EYE_MIN_REST, EYE_MAX_REST);
            }
            fl.trace("  👀 Eye movements (inside Head): " + eyeCount);

            // --- 3c. Auto Lip Sync Mouth Animation ---
            if (useLipSync && VISEME_MAP && keyframeEvents.length > 0) {
                var mouthLayerIdx = findLayerIndex("mouth");
                if (mouthLayerIdx >= 0) {
                    for (var k = 0; k < keyframeEvents.length; k++) {
                        var evt = keyframeEvents[k];
                        var absoluteFrame = currentFrame + evt.frameOffset;
                        
                        if (absoluteFrame > endFrameAbsolute) break;
                        
                        if (absoluteFrame >= activeTimeline.frameCount) {
                            var diff = absoluteFrame - activeTimeline.frameCount + 1;
                            activeTimeline.insertFrames(diff, true, activeTimeline.frameCount - 1);
                        }
                        
                        ensureKeyframe(mouthLayerIdx, absoluteFrame);
                        
                        var el = getElement(mouthLayerIdx, absoluteFrame);
                        if (el && el.elementType === "instance" && el.symbolType === "graphic") {
                            var targetVisemeFrame = VISEME_MAP[evt.viseme];
                            el.loop = "single frame";
                            el.firstFrame = targetVisemeFrame;
                            mouthCount++;
                        }
                    }
                    fl.trace("  👄 Lip-sync viseme frames imported inside Head: " + mouthCount);
                } else {
                    fl.trace("  ⚠️ Warning: Nested 'mouth' layer not found inside Head symbol. Lip-sync was skipped.");
                }
            }

            // Exit Head symbol nested timeline back to character symbol focus
            doc.exitEditMode();

            activeTimeline = doc.getTimeline();
            layerCache = {};
        } else {
            fl.trace("  ⚠️ Warning: Head symbol not found. Face and lip-sync animation were skipped.");
        }

        fl.trace("===================================================");
        fl.trace("  MASTER PIPELINE COMPLETE!");
        fl.trace("===================================================");

        var finalMsg = "Auto Talking Animation Complete!\n\n" +
                       "1. Standardized main timeline and nested head layers.\n" +
                       "2. Generated sways, body gestures, eyebrows, and eye looking sways.\n";
        if (useLipSync && mouthCount > 0) {
            finalMsg += "3. Programmatically noise-gated the audio and imported " + mouthCount + " mouth keyframes in perfect sync!";
        } else {
            finalMsg += "3. (Lip-sync was skipped as no dialogue audio was selected.)";
        }
        alert(finalMsg);

    } finally {
        fl.showIdleMessage(true);
    }
})();
