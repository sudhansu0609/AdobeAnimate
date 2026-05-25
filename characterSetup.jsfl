(function characterSetup() {
    var doc = fl.getDocumentDOM();
    if (!doc) {
        alert("No document open!");
        return;
    }

    // Enable Advanced Layers to allow filters and color transforms on layers/graphic symbols
    var currentTml = doc.getTimeline();
    if (currentTml) {
        currentTml.advancedLayersEnabled = true;
    }

    var selection = doc.selection;
    if (!selection || selection.length === 0) {
        alert("Please select your character symbol instance on the stage first!");
        return;
    }

    var selectedItem = selection[0];
    if (selectedItem.elementType !== "instance" || !selectedItem.libraryItem) {
        alert("Selection must be a graphic or movie clip symbol instance!");
        return;
    }

    // =====================================================================
    //  CONFIGURABLE PARAMETERS
    //  Adjust these to change the default duration, shadow angle, and offset!
    // =====================================================================
    var DEFAULT_SECONDS = 185;   // Auto-extends timeline to this duration (no prompts!)
    var SHADOW_OFFSET_X = -35;   // Negative moves shadow left, positive right, 0 centered
    var SHADOW_SKEW_X = -30;   // Floor shadow horizontal skew angle in degrees
    var SHADOW_SCALE_Y = 0.25;  // Floor shadow vertical height squash factor (25%)
    var BREATHING_SQUASH = 0.96;  // Breathing box squash factor (0.96 = 4% squash)

    var fps = doc.frameRate;

    fl.trace("===================================================");
    fl.trace("  STARTING ADVANCED ONE-CLICK CHARACTER SETUP");
    fl.trace("  Scanning for root character symbol...");
    fl.trace("===================================================");

    // Helper: normalize string for matching
    function normalize(name) {
        return name ? name.toLowerCase() : "";
    }

    // Helper: get unique symbol name in the library to avoid naming collisions
    function getUniqueSymbolName(name) {
        var uniqueName = name;
        var counter = 1;
        while (doc.library.itemExists(uniqueName)) {
            uniqueName = name + "_" + counter;
            counter++;
        }
        return uniqueName;
    }

    // Helper: Check if a symbol is just a wrapper containing another single symbol instance
    function isWrapperSymbol(element) {
        if (!element || element.elementType !== "instance" || !element.libraryItem || !element.libraryItem.timeline) {
            return false;
        }
        var timeline = element.libraryItem.timeline;
        if (timeline.layers.length !== 1) {
            return false;
        }
        var layer = timeline.layers[0];
        if (!layer.frames || layer.frames.length === 0) {
            return false;
        }
        var frame = layer.frames[0];
        if (!frame.elements || frame.elements.length !== 1) {
            return false;
        }
        var child = frame.elements[0];
        if (child.elementType !== "instance" || !child.libraryItem) {
            return false;
        }
        return true;
    }

    // Timeline and Rig Global variables (assigned during rig setup)
    var tml = null;
    var masterIdx = 0;
    var mLayer = null;
    var initialBoxX = 0;
    var initialBoxY = 0;

    // Helper: ensure a keyframe exists at the specified frame index
    function ensureKeyframe(layerIndex, frameIndex) {
        try {
            tml.setSelectedLayers(layerIndex, true);
            tml.setSelectedFrames(frameIndex, frameIndex, true);
            var ly = tml.layers[layerIndex];
            var fr = ly.frames[frameIndex];
            if (!fr || fr.startFrame !== frameIndex) {
                tml.insertKeyframe();
            }
        } catch (e) { }
    }

    // Helper: get first element in a layer at specified frame index
    function getElement(layerIndex, frameIndex) {
        try {
            var ly = tml.layers[layerIndex];
            var fr = ly.frames[frameIndex];
            if (fr && fr.elements && fr.elements.length > 0) {
                return fr.elements[0];
            }
        } catch (e) { }
        return null;
    }

    // Helper: create classic tween in a frame range on a layer
    function createClassicTweenRange(layerIndex, start, end) {
        try {
            tml.setSelectedLayers(layerIndex, true);
            tml.setSelectedFrames([layerIndex, start, end], true);
            tml.createMotionTween();
        } catch (e) {
            try {
                fl.runMenuCommand("Insert Classic Tween");
            } catch (e2) { }
        }
    }

    // Helper: set alpha of breathing box to 0 (completely invisible) using layer color transform
    function setAlphaToZero(frameIndex) {
        try {
            if (mLayer) {
                mLayer.setColorTransformAtFrame(frameIndex, {
                    colorAlphaAmount: 0,
                    colorAlphaPercent: 0,
                    colorRedAmount: 0,
                    colorRedPercent: 100,
                    colorGreenAmount: 0,
                    colorGreenPercent: 100,
                    colorBlueAmount: 0,
                    colorBluePercent: 100
                });
            }
        } catch (e) { }
    }

    // Helper: set scale of the breathing box at keyframe
    // Pivot and position are preserved perfectly by avoiding transform point recalculations in keyframes
    function setBoxState(frameIndex, scaleY) {
        ensureKeyframe(masterIdx, frameIndex);
        tml.currentFrame = frameIndex;
        var el = getElement(masterIdx, frameIndex);
        if (el) {
            try {
                doc.selection = [el];

                // Align transformation point to bottom-center registration point (0, 0)
                doc.setTransformationPoint({ x: 0, y: 0 });

                // Apply scale Y
                el.scaleY = scaleY;

                // Prevent any stage position shift/drift
                el.x = initialBoxX;
                el.y = initialBoxY;
            } catch (e) { }
        }
        setAlphaToZero(frameIndex);
    }




    // =====================================================================
    //  STEP 1: RECURSIVE ROOT SYMBOL SCANNER & CLEANUP
    //  Unwraps container wrappers and filters out old shadow and breathing box pieces.
    // =====================================================================
    var sel = doc.selection;
    var candidate = null;
    var toDelete = [];

    // Filter selection to isolate character symbol candidate and remove old rig pieces
    for (var s = 0; s < sel.length; s++) {
        var item = sel[s];
        if (item.elementType === "instance" && item.libraryItem) {
            var libName = item.libraryItem.name.toLowerCase();
            if (libName.indexOf("shadow") !== -1 || libName.indexOf("breathingbox") !== -1 || libName.indexOf("master_control") !== -1) {
                toDelete.push(item);
            } else {
                if (!candidate) {
                    candidate = item;
                } else {
                    // Keep the larger element as the true character symbol
                    var candArea = candidate.width * candidate.height;
                    var itemArea = item.width * item.height;
                    if (itemArea > candArea) {
                        toDelete.push(candidate);
                        candidate = item;
                    } else {
                        toDelete.push(item);
                    }
                }
            }
        }
    }

    // Delete old rig components to keep canvas clean
    if (toDelete.length > 0) {
        try {
            doc.selection = toDelete;
            doc.deleteSelection();
        } catch (e) { }
    }

    if (candidate) {
        doc.selection = [candidate];
    } else if (sel && sel.length > 0) {
        candidate = sel[0];
        doc.selection = [candidate];
    }

    var rootEl = null;
    var maxTries = 5;

    // Recursively unwrap nested wrappers to get the true character symbol
    for (var t = 0; t < maxTries; t++) {
        var activeSel = doc.selection;
        if (!activeSel || activeSel.length === 0) break;

        var currentItem = activeSel[0];
        if (isWrapperSymbol(currentItem)) {
            try {
                doc.breakApart();
            } catch (e) {
                break;
            }
        } else {
            rootEl = currentItem;
            break;
        }
    }

    if (!rootEl) {
        rootEl = candidate;
    }

    if (!rootEl) {
        alert("Could not identify the true Character Symbol.\n\n" +
            "Please make sure your character symbol is selected on the stage!");
        return;
    }

    var rawItemName = rootEl.libraryItem.name;
    var baseName = rawItemName.substring(rawItemName.lastIndexOf("/") + 1);
    var riggedSymbolName = getUniqueSymbolName(baseName + "_Rigged");

    fl.trace("  ✓ Isolated root character symbol: " + baseName);

    // =====================================================================
    //  STEP 2: CONVERT SELECTED CHARACTER TO RIGGED MASTER SYMBOL
    // =====================================================================
    try {
        doc.convertToSymbol("graphic", riggedSymbolName, "bottom center");
        var symbolInstance = (doc.selection && doc.selection.length > 0) ? doc.selection[0] : null;
        if (symbolInstance) {
            doc.setTransformationPoint({ x: 0, y: 0 });
        }
        fl.trace("  ✓ Created rigged master symbol in library and set pivot to bottom-center: " + riggedSymbolName);
    } catch (e) {
        alert("Failed to convert selected character to symbol. Please ensure a valid character is selected!");
        return;
    }

    // =====================================================================
    //  STEP 3: ENTER THE RIGGED MASTER SYMBOL TIMELINE IN EDIT MODE
    // =====================================================================
    try {
        doc.library.editItem(riggedSymbolName);
        tml = doc.getTimeline();
        if (tml) {
            tml.advancedLayersEnabled = true;
        }
    } catch (e) {
        alert("Failed to edit the rigged master symbol timeline. Naming or library access issue!");
        return;
    }

    // The converted symbol contains exactly 1 layer with our character instance
    var bodyLayer = null;
    try {
        bodyLayer = tml.layers[0];
        bodyLayer.name = "character";
        fl.trace("  ✓ Standardized layer 0 name to 'character'.");
    } catch (e) {
        alert("Rigged master symbol timeline is empty or layer is missing!");
        return;
    }


    // =====================================================================
    //  STEP 4: RENAME NESTED HEAD SYMBOL LAYERS (RECURSIVELY)
    // =====================================================================
    try {
        var bodyEl = (bodyLayer && bodyLayer.frames && bodyLayer.frames[0] && bodyLayer.frames[0].elements && bodyLayer.frames[0].elements.length > 0) ? bodyLayer.frames[0].elements[0] : null;
        if (bodyEl && bodyEl.libraryItem && bodyEl.libraryItem.timeline) {
            var charTimeline = bodyEl.libraryItem.timeline;
            var charLayers = charTimeline ? charTimeline.layers : null;
            var headEl = null;

            if (charLayers) {
                // 1. Rename outer body layers inside the Character symbol
                for (var i = 0; i < charLayers.length; i++) {
                    var layer = charLayers[i];
                    if (!layer || layer.layerType === "folder") continue;
                    var lname = normalize(layer.name);
                    if (lname.indexOf("layer") === 0) continue;
                    if (lname.indexOf("sound") !== -1) continue;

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

                // 2. Scan Character timeline layers to find the Head symbol instance
                for (var i = 0; i < charLayers.length; i++) {
                    var frame = (charLayers[i] && charLayers[i].frames) ? charLayers[i].frames[0] : null;
                    if (frame && frame.elements && frame.elements.length > 0) {
                        for (var e = 0; e < frame.elements.length; e++) {
                            var el = frame.elements[e];
                            if (el && el.elementType === "instance" && el.libraryItem) {
                                var libName = el.libraryItem.name.toLowerCase();
                                var layerName = charLayers[i].name.toLowerCase();
                                if (layerName === "head" || libName.indexOf("head") !== -1 || libName.indexOf("face") !== -1) {
                                    headEl = el;
                                    charLayers[i].name = "head";
                                    break;
                                }
                            }
                        }
                    }
                    if (headEl) break;
                }
            }

            // 3. Rename facial layers inside the Head symbol's nested timeline
            if (headEl && headEl.libraryItem && headEl.libraryItem.timeline) {
                var headTimeline = headEl.libraryItem.timeline;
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
                fl.trace("  ✓ Standardized nested facial layers inside Head symbol: '" + headEl.libraryItem.name + "'");
            } else {
                fl.trace("  ⚠️ Warning: Nested Head symbol not found or has no timeline inside.");
            }
        }
    } catch (e) {
        fl.trace("  ⚠️ Warning: Failed recursively renaming facial or body layers.");
    }


    // =====================================================================
    //  STEP 5: LOCK INITIAL CHARACTER LAYER & CREATE SHADOW LAYER BELOW
    // =====================================================================
    bodyLayer.locked = true;

    // Add shadow layer BELOW body (index 1)
    tml.addNewLayer("shadow", "normal", false);
    tml = doc.getTimeline(); // Refresh timeline layers
    var shadowLayer = tml.layers[1];
    fl.trace("  ✓ Created new 'shadow' layer below character.");

    // =====================================================================
    //  STEP 6: COPY CHARACTER FRAME ON SHADOW LAYER
    // =====================================================================
    bodyLayer.locked = false;
    tml.setSelectedLayers(0);
    tml.setSelectedFrames(0, 0);
    tml.copyFrames();

    // Lock body again to prevent interference with shadow actions
    bodyLayer.locked = true;

    // Paste onto shadow layer
    tml.setSelectedLayers(1);
    tml.setSelectedFrames(0, 0);
    tml.pasteFrames();
    fl.trace("  ✓ Copied character frame onto shadow layer.");

    // =====================================================================
    //  STEP 7: SILENT TIMELINE EXTENSION INSIDE MASTER SYMBOL
    // =====================================================================
    var targetFrames = Math.max(1, Math.round(DEFAULT_SECONDS * fps));

    // Extend both body and shadow layers
    for (var l = 0; l < tml.layers.length; l++) {
        var ly = tml.layers[l];
        if (ly.layerType === "folder") continue;
        var layerFrames = ly.frames.length;
        if (layerFrames < targetFrames) {
            var missing = targetFrames - layerFrames;
            tml.setSelectedLayers(l);
            var lastIndex = Math.max(0, layerFrames - 1);
            tml.setSelectedFrames(lastIndex, lastIndex);
            tml.insertFrames(missing);
        }
    }
    fl.trace("  ✓ Silently extended timeline layers inside master symbol to " + targetFrames + " frames (" + DEFAULT_SECONDS + "s).");

    // =====================================================================
    //  STEP 8: SHADOW FILTERS & MATHEMATICAL SQUASH/SKEW/SHIFT
    // =====================================================================
    var shadowEl = (shadowLayer.frames[0] && shadowLayer.frames[0].elements.length > 0) ? shadowLayer.frames[0].elements[0] : null;
    var originalCharEl = (bodyLayer.frames[0] && bodyLayer.frames[0].elements.length > 0) ? bodyLayer.frames[0].elements[0] : null;

    if (shadowEl && originalCharEl) {
        doc.selection = [shadowEl];

        // 1. Black Tint (100%)
        doc.setInstanceTint(0x000000, 100);

        // 2. Adjust Color Filter
        shadowLayer.setFiltersAtFrame(0, [{
            name: "adjustColorFilter",
            brightness: 0,
            contrast: 0,
            saturation: 0,
            hue: 0
        }]);

        // 3. Alpha (40%) color transform
        shadowLayer.setColorTransformAtFrame(0, {
            colorAlphaAmount: 0,
            colorAlphaPercent: 40,
            colorRedAmount: 0,
            colorRedPercent: 100,
            colorGreenAmount: 0,
            colorGreenPercent: 100,
            colorBlueAmount: 0,
            colorBluePercent: 100
        });

        // 4. Pivot point at character's left toe
        var leftToeX = originalCharEl.left + (originalCharEl.width * 0.15);
        var leftToeY = originalCharEl.top + originalCharEl.height;

        doc.setTransformationPoint({ x: leftToeX, y: leftToeY });
        var pivot = shadowEl.getTransformationPoint();
        if (!pivot) pivot = { x: leftToeX, y: leftToeY };

        // 5. Squash, Skew, and Shift Shadow mathematically
        function squashSkewShiftShadow(el, pvt, scaleY, skewXDegrees, offsetX) {
            if (!el) return;
            var m = el.matrix;
            var px = pvt.x;
            var py = pvt.y;
            var s = scaleY;
            var k = Math.tan(skewXDegrees * Math.PI / 180);

            var b_prime = m.b * s;
            var d_prime = m.d * s;
            var ty_prime = m.ty * s + (1 - s) * py;

            m.a = m.a + k * b_prime;
            m.c = m.c + k * d_prime;
            m.tx = m.tx + k * (ty_prime - py) + offsetX;
            m.b = b_prime;
            m.d = d_prime;
            m.ty = ty_prime;

            el.matrix = m;
        }

        squashSkewShiftShadow(shadowEl, pivot, SHADOW_SCALE_Y, SHADOW_SKEW_X, SHADOW_OFFSET_X);
        fl.trace("  ✓ Shadow graphic tinted black, shifted horizontally (" + SHADOW_OFFSET_X + "px), and squashed at left toe.");
    }

    // =====================================================================
    //  STEP 9: PARENTING RIG (ON CHARACTER LAYER DIRECTLY)
    // =====================================================================
    var finalBodyIdx = 0;   // "character" layer (formerly body) is at index 0
    var finalShadowIdx = 1; // "shadow" layer is at index 1

    // Unlock character and shadow layers to prepare pivots
    try {
        tml.layers[finalBodyIdx].locked = false;
        tml.layers[finalShadowIdx].locked = false;
    } catch (e) { }

    // 1. Establish the parenting links: character (0) -> shadow (1)
    try {
        tml.layers[finalShadowIdx].setRigParentAtFrame(tml.layers[finalBodyIdx], 0);
    } catch (e) { }

    // 2. Set pivots of character and shadow to bottom-center registration point (0, 0)
    try {
        var bodyEl = getElement(finalBodyIdx, 0);
        if (bodyEl) {
            doc.selection = [bodyEl];
            doc.setTransformationPoint({ x: 0, y: 0 });
        }
    } catch (e) { }

    try {
        var shadowEl = getElement(finalShadowIdx, 0);
        if (shadowEl) {
            doc.selection = [shadowEl];
            doc.setTransformationPoint({ x: 0, y: 0 });
        }
    } catch (e) { }

    // =====================================================================
    //  STEP 10: EXIT EDIT MODE BACK TO MAIN STAGE
    // =====================================================================
    doc.exitEditMode();
    fl.trace("===================================================");
    fl.trace("  ADVANCED CHARACTER RIG COMPLETED!");
    fl.trace("===================================================");

    // Unlock layers inside symbol so that it can still be animated in next step
    doc.library.editItem(riggedSymbolName);
    var tmlReset = doc.getTimeline();
    tmlReset.layers[0].locked = false; // character
    tmlReset.layers[1].locked = false; // shadow
    doc.exitEditMode();

    alert("Advanced One-Click Character Setup Complete!\n\n" +
        "1. Character isolated & converted to Rigged Master: '" + riggedSymbolName + "'\n" +
        "2. Facial/body sublayers renamed recursively inside nested timelines\n" +
        "3. Shadow layer successfully parented to character layer\n" +
        "4. Flat Floor Shadow created below and shifted horizontally (" + SHADOW_OFFSET_X + "px)\n" +
        "5. Entire character rig silently extended to " + DEFAULT_SECONDS + " seconds");
})();
