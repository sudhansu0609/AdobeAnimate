(function () {
    // =====================================================================
    //  AUTO LIP SYNC IMPORTER (RHUBARB COMPATIBLE)
    //  Parses Rhubarb Lip Sync (.txt / .tsv) timestamp files and automatically
    //  creates viseme keyframes on the selected mouth graphic symbol instance!
    //
    //  Smart Features:
    //    - Automatically runs Rhubarb in the background if audio is selected
    //      and no text file is present yet.
    //    - Calculates exact audio duration in frames and prompts you to confirm
    //      or adjust the time range.
    //    - Automatically clears/removes any pre-existing lip-sync keyframes
    //      in the specified range before importing the new ones!
    //
    //  Visemes to Frame Mapping (0-indexed):
    //    X (Idle)      -> Frame 0 (Mouth Shape 1)
    //    A (Closed)    -> Frame 1 (Mouth Shape 2)
    //    B (Slight)    -> Frame 2 (Mouth Shape 3)
    //    C (Open)      -> Frame 3 (Mouth Shape 4)
    //    D (Wide Open) -> Frame 4 (Mouth Shape 5)
    //    E (Teeth)     -> Frame 5 (Mouth Shape 6)
    //    F (F/V shape) -> Frame 6 (Mouth Shape 7)
    //    G (SH/CH)     -> Frame 7 (Mouth Shape 8)
    //    H (UW/OW)     -> Frame 8 (Mouth Shape 9)
    // =====================================================================

    var doc = fl.getDocumentDOM();
    if (!doc) {
        alert("No document is open!");
        return;
    }

    // Noise gate threshold in dB (e.g. "-21", "-45"). Set to "none" to skip noise gating.
    var NOISE_GATE_THRESHOLD = "-21";

    // Default mouth shapes mapping (1-indexed frame numbers separated by commas)
    // Slots: Neutral, Ah, D, Ee, F, L, M, Oh, R, S, Uh, Woo
    var MOUTH_MAP_STRING = "4, 1, 7, 7, 3, 1, 5, 2, 2, 7, 9, 8";

    var timeline = doc.getTimeline();
    var currentFrame = timeline.currentFrame;

    // ----- Valid Rhubarb Visemes -----
    var VALID_VISEMES = {
        "X": true, "A": true, "B": true, "C": true, "D": true, "E": true, "F": true, "G": true, "H": true
    };

    // ----- 1. Browse for Audio or Lip Sync File -----
    var fileURI = fl.browseForFileURL("select", "Select WAV Audio (*.wav), MP3 (*.mp3), or Rhubarb TXT (*.txt)");
    if (!fileURI) return;

    var txtURI = "";
    var ext = fileURI.substring(fileURI.lastIndexOf(".") + 1).toLowerCase();

    // Strict file type validation
    if (ext !== "wav" && ext !== "ogg" && ext !== "mp3" && ext !== "txt" && ext !== "tsv") {
        alert("Error: Unsupported file format selected!\n\nPlease select a WAV (.wav), MP3 (.mp3), or Rhubarb timing file (.txt).");
        return;
    }

    if (ext === "txt" || ext === "tsv") {
        txtURI = fileURI;
    } else if (ext === "wav" || ext === "ogg" || ext === "mp3") {
        var resolvedURI = fileURI;
        var dotIndex = fileURI.lastIndexOf(".");
        var basePath = (dotIndex !== -1) ? fileURI.substring(0, dotIndex) : fileURI;
        
        if (ext === "mp3") {
            fl.trace("  ⚡ Selected MP3 audio. Searching for corresponding WAV/OGG file in the same folder...");
            var wavPath1 = basePath + ".wav";
            var wavPath2 = basePath + ".WAV";
            var oggPath1 = basePath + ".ogg";
            var oggPath2 = basePath + ".OGG";
            
            if (FLfile.exists(wavPath1)) {
                resolvedURI = wavPath1;
                fl.trace("  ✓ Found matching WAV file: " + wavPath1);
            } else if (FLfile.exists(wavPath2)) {
                resolvedURI = wavPath2;
                fl.trace("  ✓ Found matching WAV file: " + wavPath2);
            } else if (FLfile.exists(oggPath1)) {
                resolvedURI = oggPath1;
                fl.trace("  ✓ Found matching OGG file: " + oggPath1);
            } else if (FLfile.exists(oggPath2)) {
                resolvedURI = oggPath2;
                fl.trace("  ✓ Found matching OGG file: " + oggPath2);
            } else {
                alert("Could not find a corresponding .wav or .ogg file in the same directory:\n" +
                      FLfile.uriToPlatformPath(basePath) + ".*\n\n" +
                      "Please select a WAV/OGG file instead.");
                return;
            }
            // Update the active file and extension
            fileURI = resolvedURI;
            ext = fileURI.substring(fileURI.lastIndexOf(".") + 1).toLowerCase();
        }
        
        txtURI = fileURI.substring(0, fileURI.lastIndexOf(".")) + ".txt";
        
        var runAnalysis = !FLfile.exists(txtURI);
        var threshInput = "none";
        
        if (runAnalysis) {
            threshInput = NOISE_GATE_THRESHOLD;
        }
        
        if (runAnalysis) {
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
                
                // Clear any pre-existing gated file to prevent false positives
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
                    fl.trace("  ⚠️ Warning: Noise gate failed. Python command not found in Windows PATH or file format unsupported.");
                    fl.trace("     (Using original audio. Make sure Python is installed and added to Windows PATH.)");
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
                      "1. Adobe Animate was already open when you added Rhubarb to your PATH. Please RESTART Adobe Animate so it can load the new Windows Environment PATH variables.\n\n" +
                      "2. OR (to bypass the restart), ensure you extracted the Rhubarb folder exactly to 'C:\\Rhubarb' or copy 'rhubarb.exe' and its DLL files directly into your Animate Commands folder:\n" +
                      fl.configURI + "Commands/");
                return;
            }
            fl.trace("  ✓ Rhubarb analysis complete. Generated: " + nativeTxtPath);
        }
    } else {
        alert("Unsupported file type! Please select a WAV/OGG audio file or a Rhubarb TXT/TSV file.");
        return;
    }

    var fileContent = FLfile.read(txtURI);
    if (!fileContent) {
        alert("Lip sync timing file is empty or cannot be read!");
        return;
    }

    // ----- 2. Identify the Mouth Layer & Symbol Instance -----
    var mouthLayerIndex = -1;
    var mouthEl = null;

    // Try to find if a symbol is currently selected on the stage
    var selection = doc.selection;
    if (selection && selection.length > 0) {
        var selItem = selection[0];
        if (selItem.elementType === "instance" && selItem.symbolType === "graphic") {
            mouthEl = selItem;
            mouthLayerIndex = timeline.currentLayer;
        }
    }

    // If nothing was selected, search the active timeline for a layer named "mouth", "lip", or "jaw"
    if (!mouthEl) {
        var layers = timeline.layers;
        for (var i = 0; i < layers.length; i++) {
            if (layers[i].name) {
                var lname = layers[i].name.toLowerCase();
                if (lname.indexOf("mouth") !== -1 || lname.indexOf("lip") !== -1 || lname.indexOf("jaw") !== -1) {
                    var frame = layers[i].frames[currentFrame];
                    if (frame && frame.elements.length > 0) {
                        for (var e = 0; e < frame.elements.length; e++) {
                            var el = frame.elements[e];
                            if (el.elementType === "instance" && el.symbolType === "graphic") {
                                mouthEl = el;
                                mouthLayerIndex = i;
                                break;
                            }
                        }
                    }
                }
            }
            if (mouthEl) break;
        }
    }

    if (!mouthEl || mouthLayerIndex < 0) {
        alert("Mouth Graphic Symbol Instance not found!\n\n" +
              "Please select the mouth symbol instance on the stage first,\n" +
              "or ensure your timeline has a layer named 'mouth' containing the symbol.");
        return;
    }

    // ----- 3. Parse Rhubarb file and calculate total duration -----
    var lines = fileContent.split(/\r?\n/);
    var keyframeEvents = [];
    var maxOffset = 0;

    for (var l = 0; l < lines.length; l++) {
        var line = lines[l].replace(/^\s+|\s+$/g, ""); // trim
        if (line === "") continue;

        var tokens = line.split(/\s+/);
        if (tokens.length < 2) continue;

        var timestamp = parseFloat(tokens[0]);
        var viseme = tokens[1].toUpperCase();

        if (isNaN(timestamp) || !VALID_VISEMES[viseme]) {
            fl.trace("  ⚠️ Warning: Skipped invalid line: '" + line + "'");
            continue;
        }

        var offset = Math.round(timestamp * doc.frameRate);
        if (offset > maxOffset) {
            maxOffset = offset;
        }

        keyframeEvents.push({
            time: timestamp,
            viseme: viseme,
            frameOffset: offset
        });
    }

    // ----- 3b. Smart Jitter & Noise Filter (Noise Gate) -----
    // Any viseme that lasts less than 3 frames (e.g., 0.08s at 24fps) and is surrounded by
    // Neutral (X) is treated as background mic noise/breathing and converted to X.
    var cleanedEvents = [];
    var minDurationFrames = 3;
    for (var k = 0; k < keyframeEvents.length; k++) {
        var currentEvt = keyframeEvents[k];
        var nextEvt = keyframeEvents[k + 1];
        
        var duration = 999;
        if (nextEvt) {
            duration = nextEvt.frameOffset - currentEvt.frameOffset;
        }
        
        if (currentEvt.viseme !== "X" && duration < minDurationFrames) {
            var prevEvt = keyframeEvents[k - 1];
            var isSurroundedBySilence = (!prevEvt || prevEvt.viseme === "X") && (!nextEvt || nextEvt.viseme === "X");
            if (isSurroundedBySilence) {
                currentEvt.viseme = "X"; // Convert noise spike to neutral closed mouth
            }
        }
        cleanedEvents.push(currentEvt);
    }
    keyframeEvents = cleanedEvents;

    if (keyframeEvents.length === 0) {
        alert("No valid lip sync data found in the selected file!");
        return;
    }

    // ----- 4. Prompt for Time Range (Frame Range) -----
    var calculatedEndFrame = currentFrame + maxOffset;
    var input = prompt(
        "AUTO LIP SYNC IMPORTER\n\n" +
        "Mouth Symbol: '" + mouthEl.libraryItem.name + "'\n" +
        "Mouth Layer: '" + timeline.layers[mouthLayerIndex].name + "'\n\n" +
        "Dialogue Duration: " + maxOffset + " frames.\n" +
        "Start Frame: " + currentFrame + "\n\n" +
        "Enter the END frame number for the lip-sync animation:\n" +
        "(All pre-existing keyframes/tweens in this range will be cleared!)",
        String(calculatedEndFrame)
    );

    if (!input || input === "null") return; // User cancelled

    var endFrame = parseInt(input, 10);
    if (isNaN(endFrame) || endFrame <= currentFrame) {
        alert("End frame must be greater than start frame (" + currentFrame + ").");
        return;
    }

    var mappingInput = MOUTH_MAP_STRING;

    var frameArr = mappingInput.split(",");
    if (frameArr.length < 12) {
        alert("You must enter exactly 12 frame numbers separated by commas!");
        return;
    }

    // Parse values (subtract 1 for 0-indexed JSFL frames)
    var mappedFrames = [];
    for (var f = 0; f < 12; f++) {
        var num = parseInt(frameArr[f].replace(/^\s+|\s+$/g, ""), 10);
        if (isNaN(num) || num < 1) num = 1; // Fallback to frame 1
        mappedFrames.push(num - 1);
    }

    // Build the dynamic viseme map mapping Rhubarb's 9 letters to your timeline frames
    var VISEME_MAP = {
        "X": mappedFrames[0],   // Neutral (Slot 1)
        "A": mappedFrames[6],   // M (Slot 7)
        "B": mappedFrames[9],   // S (Slot 10)
        "C": mappedFrames[10],  // Uh (Slot 11)
        "D": mappedFrames[1],   // Ah (Slot 2)
        "E": mappedFrames[3],   // Ee (Slot 4)
        "F": mappedFrames[4],   // F (Slot 5)
        "G": mappedFrames[8],   // R (Slot 9)
        "H": mappedFrames[11]   // Woo (Slot 12)
    };

    fl.trace("===================================================");
    fl.trace("  RHUBARB AUTO LIP SYNC IMPORTER");
    fl.trace("  Mouth Symbol: '" + mouthEl.libraryItem.name + "'");
    fl.trace("  Target Layer: '" + timeline.layers[mouthLayerIndex].name + "'");
    fl.trace("  Range: frame " + currentFrame + " → " + endFrame);
    fl.trace("===================================================");

    // Clears existing keyframes and tweens in the range to wipe out previous lip-syncing
    function clearAnimationRange(layerIdx, start, end) {
        if (layerIdx < 0) return;
        try {
            var clearStart = start + 1;
            var clearEnd = end;
            
            if (clearStart <= clearEnd) {
                timeline.setSelectedLayers(layerIdx);
                timeline.setSelectedFrames(clearStart, clearEnd);
                timeline.clearKeyframes();
                try { fl.runMenuCommand("Clear Classic Tween"); } catch (e) {}
                try { fl.runMenuCommand("Remove Tween"); } catch (e) {}
            }
        } catch (e) {}
    }

    try {
        fl.showIdleMessage(false);

        // --- Step A: Clear existing animations in this range on the mouth layer ---
        clearAnimationRange(mouthLayerIndex, currentFrame, endFrame);
        fl.trace("  ✓ Wiped out pre-existing lip sync keyframes in the selected range.");

        // Select the target mouth layer
        timeline.setSelectedLayers(mouthLayerIndex);

        var keyframeCount = 0;
        for (var k = 0; k < keyframeEvents.length; k++) {
            var evt = keyframeEvents[k];
            var absoluteFrame = currentFrame + evt.frameOffset;

            // Stop generating if we exceed the user-specified end frame
            if (absoluteFrame > endFrame) {
                break;
            }

            // Ensure the timeline is long enough to fit the animation
            if (absoluteFrame >= timeline.frameCount) {
                var diff = absoluteFrame - timeline.frameCount + 1;
                timeline.insertFrames(diff, true, timeline.frameCount - 1);
            }

            // Select and insert keyframe if not already present
            timeline.setSelectedFrames(absoluteFrame, absoluteFrame);
            var fr = timeline.layers[mouthLayerIndex].frames[absoluteFrame];
            if (!fr || !fr.isKeyframe) {
                timeline.insertKeyframe(absoluteFrame);
            }

            // Get the graphic element on the newly created keyframe
            var el = null;
            var frameObj = timeline.layers[mouthLayerIndex].frames[absoluteFrame];
            if (frameObj && frameObj.elements && frameObj.elements.length > 0) {
                el = frameObj.elements[0];
            }

            if (el && el.elementType === "instance" && el.symbolType === "graphic") {
                var targetVisemeFrame = VISEME_MAP[evt.viseme];
                
                // Configure graphic symbol loop options
                el.loop = "single frame";
                el.firstFrame = targetVisemeFrame;
                keyframeCount++;
            }
        }

        fl.trace("  ✓ Processed and mapped " + keyframeCount + " visemes successfully.");
        fl.trace("===================================================");
        fl.trace("  LIP SYNC COMPLETE!");
        fl.trace("===================================================");

        alert("Auto Lip Sync Import Complete!\n\n" +
              "1. Wiped previous lip-sync inside range: " + currentFrame + " to " + endFrame + "\n" +
              "2. Mapped " + keyframeCount + " new mouth shapes on layer '" +
              timeline.layers[mouthLayerIndex].name + "'.");

    } finally {
        fl.showIdleMessage(true);
    }
})();
