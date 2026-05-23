
(function () {
    // =====================================================================
    //  Random Talking Body Movement
    //  Generates random left/right hand + body gestures across a frame range
    //  to simulate natural body movement while a character is talking.
    //
    //  Usage: Place playhead at the start frame, run the command.
    //         A dialog will ask for the end frame (or total duration).
    // =====================================================================

    // ----------------- CONFIG -----------------
    var FORCE_DIRECTION = "ccw";

    // safe-run: try to load optional config script
    var file = fl.configURI + "Commands/commonVariables.jsfl";
    try {
        fl.runScript(file);
    } catch (e) {
        // ignore if not present
    }

    var doc = fl.getDocumentDOM();
    if (!doc) {
        alert("No document is open!");
        return;
    }

    var timeline = doc.getTimeline();
    var layers = timeline.layers;
    var currentFrame = timeline.currentFrame;

    // ----- Read CONFIG with fallbacks -----
    var limbMoveFrames = (typeof CONFIG !== "undefined" && CONFIG.limbMoveFrames) ? CONFIG.limbMoveFrames : 10;

    var HAND_DEG = (typeof CONFIG !== "undefined" && CONFIG.handSwayDegrees) ? CONFIG.handSwayDegrees : 12;
    var WRIST_DEG = (typeof CONFIG !== "undefined" && CONFIG.wristSwayDegrees) ? CONFIG.wristSwayDegrees : 10;
    var PALM_DEG = (typeof CONFIG !== "undefined" && CONFIG.palmSwayDegrees) ? CONFIG.palmSwayDegrees : 8;
    var BODY_DEG = (typeof CONFIG !== "undefined" && CONFIG.bodySwayDegrees) ? CONFIG.bodySwayDegrees : 4;

    // ----- Prompt user for frame range -----
    var input = prompt(
        "Random Talking Body Movement\n\n" +
        "Current frame (start): " + currentFrame + "\n\n" +
        "Enter the END frame number for the animation range:\n" +
        "(e.g. if your dialog runs from frame 0 to 120, enter 120)",
        String(currentFrame + 120)
    );

    if (!input || input === "null") {
        // User cancelled
        return;
    }

    var endFrameAbsolute = parseInt(input, 10);
    if (isNaN(endFrameAbsolute) || endFrameAbsolute <= currentFrame) {
        alert("Invalid end frame. Must be greater than current frame (" + currentFrame + ").");
        return;
    }

    var totalFrames = endFrameAbsolute - currentFrame;

    // ----- Randomization parameters -----
    // Each gesture cycle: move out (limbMoveFrames) + hold/gap + move back (limbMoveFrames)
    // A full cycle takes roughly: limbMoveFrames * 2 + random gap
    var MIN_GAP = 3;    // minimum gap between move-out end and move-back start
    var MAX_GAP = 12;   // maximum gap
    var MIN_REST = 5;   // minimum rest between cycles
    var MAX_REST = 20;  // maximum rest between cycles

    // Degree randomization range (multiplied by base degree values)
    var MIN_DEG_MULT = 0.5;  // minimum 50% of base degrees
    var MAX_DEG_MULT = 1.3;  // maximum 130% of base degrees

    // Duration randomization (frames for each move segment)
    var MIN_MOVE_FRAMES = Math.max(4, Math.floor(limbMoveFrames * 0.6));
    var MAX_MOVE_FRAMES = Math.ceil(limbMoveFrames * 1.4);

    // Available gesture types to randomly choose from
    // "right"       = right hand + body sway
    // "left"        = left hand + body sway
    // "both"        = both hands + body sway
    // "bodyOnly"    = just body sway (subtle idle movement)
    var GESTURE_TYPES = ["right", "left", "right", "left", "both", "bodyOnly"];
    //                   weighted: right & left more likely than both or bodyOnly

    // ----------------- HELPERS -----------------
    function findLayerIndex(name) {
        for (var i = 0; i < layers.length; i++) {
            if (layers[i].name && layers[i].name.toLowerCase() === name.toLowerCase()) {
                return i;
            }
        }
        return -1;
    }

    function ensureKeyframe(layerIndex, frameIndex) {
        timeline.setSelectedLayers(layerIndex);
        timeline.setSelectedFrames(frameIndex, frameIndex);
        var fr = layers[layerIndex].frames[frameIndex];
        if (!fr || !fr.isKeyframe) {
            timeline.insertKeyframe(frameIndex);
        }
    }

    function getElement(layerIndex, frameIndex) {
        var fr = layers[layerIndex].frames[frameIndex];
        if (fr && fr.elements && fr.elements.length > 0) {
            return fr.elements[0];
        }
        return null;
    }

    function createClassicTweenRange(layerIndex, start, end) {
        timeline.setSelectedLayers(layerIndex);
        timeline.setSelectedFrames(start, end);
        timeline.createMotionTween();
    }

    function desiredSignFromForce() {
        return (FORCE_DIRECTION && FORCE_DIRECTION.toLowerCase() === "cw") ? -1 : 1;
    }

    function rotateMatrixAroundPivotConsistent(el, degrees) {
        if (!el) {
            return false;
        }
        try {
            var pivot = el.getTransformationPoint();
            if (!pivot) {
                pivot = { x: 0, y: 0 };
            }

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
            tx -= px;
            ty -= py;

            var newA = a * cos - b * sin;
            var newB = a * sin + b * cos;
            var newC = c * cos - d * sin;
            var newD = c * sin + d * cos;

            m.a = newA;
            m.b = newB;
            m.c = newC;
            m.d = newD;
            m.tx = tx * cos - ty * sin + px;
            m.ty = tx * sin + ty * cos + py;

            el.matrix = m;
            return true;
        } catch (err) {
            return false;
        }
    }

    // Animate a single limb: rotate from current pose at sFrame to rotated pose at eFrame
    function animateLimb(layerName, sFrame, eFrame, degrees) {
        var idx = findLayerIndex(layerName);
        if (idx < 0) {
            return; // layer not found, skip silently
        }

        ensureKeyframe(idx, sFrame);
        ensureKeyframe(idx, eFrame);

        var elEnd = getElement(idx, eFrame);
        if (!elEnd) {
            return;
        }

        rotateMatrixAroundPivotConsistent(elEnd, -degrees);
        createClassicTweenRange(idx, sFrame, eFrame);
    }

    // ----- Random number helpers -----
    function randInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    function randFloat(min, max) {
        return Math.random() * (max - min) + min;
    }

    function randomChoice(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    }

    // ----- Generate a single gesture cycle -----
    // Returns the total frames consumed by this cycle (so we know where the next one starts)
    function generateGesture(gestureType, frameOffset) {
        var moveFrames = randInt(MIN_MOVE_FRAMES, MAX_MOVE_FRAMES);
        var gap = randInt(MIN_GAP, MAX_GAP);
        var degMult = randFloat(MIN_DEG_MULT, MAX_DEG_MULT);

        // Randomly flip the direction of the sway (positive or negative)
        var dirSign = (Math.random() < 0.5) ? 1 : -1;

        var handDeg = HAND_DEG * degMult * dirSign;
        var wristDeg = WRIST_DEG * degMult * dirSign;
        var palmDeg = PALM_DEG * degMult * dirSign;
        var bodyDeg = BODY_DEG * degMult * dirSign;

        // Move-out phase: frameOffset -> frameOffset + moveFrames
        var moveOutStart = currentFrame + frameOffset;
        var moveOutEnd = moveOutStart + moveFrames;

        // Move-back phase: moveOutEnd + gap -> moveOutEnd + gap + moveFrames
        var moveBackStart = moveOutEnd + gap;
        var moveBackEnd = moveBackStart + moveFrames;

        // Check if the whole cycle fits within our range
        if (moveBackEnd > endFrameAbsolute) {
            return -1; // signal: doesn't fit
        }

        // Execute the gesture based on type
        if (gestureType === "right" || gestureType === "both") {
            // Move out
            animateLimb("rightArm", moveOutStart, moveOutEnd, handDeg);
            animateLimb("rightWrist", moveOutStart, moveOutEnd, wristDeg);
            animateLimb("rightPalm", moveOutStart, moveOutEnd, palmDeg);
            // Move back (reverse degrees)
            animateLimb("rightArm", moveBackStart, moveBackEnd, -handDeg);
            animateLimb("rightWrist", moveBackStart, moveBackEnd, -wristDeg);
            animateLimb("rightPalm", moveBackStart, moveBackEnd, -palmDeg);
        }

        if (gestureType === "left" || gestureType === "both") {
            // For "both", give left hand a slightly different intensity
            var leftMult = (gestureType === "both") ? randFloat(0.6, 1.0) : 1.0;
            // Move out
            animateLimb("leftArm", moveOutStart, moveOutEnd, handDeg * leftMult);
            animateLimb("leftWrist", moveOutStart, moveOutEnd, wristDeg * leftMult);
            animateLimb("leftPalm", moveOutStart, moveOutEnd, palmDeg * leftMult);
            // Move back
            animateLimb("leftArm", moveBackStart, moveBackEnd, -handDeg * leftMult);
            animateLimb("leftWrist", moveBackStart, moveBackEnd, -wristDeg * leftMult);
            animateLimb("leftPalm", moveBackStart, moveBackEnd, -palmDeg * leftMult);
        }

        // Body always moves (adds subtle sway during talking)
        var bodyMult = (gestureType === "bodyOnly") ? randFloat(0.3, 0.7) : 1.0;
        animateLimb("body", moveOutStart, moveOutEnd, bodyDeg * bodyMult);
        animateLimb("body", moveBackStart, moveBackEnd, -bodyDeg * bodyMult);

        // Total frames consumed: from offset start to moveBackEnd + rest gap
        var totalConsumed = (moveBackEnd - currentFrame - frameOffset);
        return totalConsumed;
    }

    // =====================================================================
    //  MAIN LOOP: Fill the frame range with random gestures
    // =====================================================================
    var cursor = 0; // offset from currentFrame
    var gestureCount = 0;
    var maxGestures = 500; // safety limit

    fl.trace("=== Random Talking Body Movement ===");
    fl.trace("Frame range: " + currentFrame + " to " + endFrameAbsolute + " (" + totalFrames + " frames)");

    while (cursor < totalFrames && gestureCount < maxGestures) {
        // Pick a random gesture type
        var gestureType = randomChoice(GESTURE_TYPES);

        // Try to generate it
        var consumed = generateGesture(gestureType, cursor);

        if (consumed < 0) {
            // Doesn't fit — we're done
            fl.trace("  No more room for gestures at offset " + cursor);
            break;
        }

        fl.trace("  Gesture #" + (gestureCount + 1) + ": " + gestureType +
                 " at frames " + (currentFrame + cursor) + "-" + (currentFrame + cursor + consumed));

        gestureCount++;

        // Advance cursor past this cycle + random rest period
        var rest = randInt(MIN_REST, MAX_REST);
        cursor += consumed + rest;
    }

    fl.trace("Generated " + gestureCount + " random gestures.");
    fl.trace("=== Done ===");

    alert("Random Talking Body Movement complete!\n\n" +
          "Generated " + gestureCount + " gesture cycles\n" +
          "from frame " + currentFrame + " to " + endFrameAbsolute + ".\n\n" +
          "Check the Output panel for details.");
})();
