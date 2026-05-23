
(function () {
    // =====================================================================
    //  AUTO TALKING ANIMATION
    //  Master wrapper that generates random, natural-looking animations
    //  across a given frame range while a character is talking:
    //
    //    1. Random LEFT / RIGHT hand + body gestures (from existing scripts)
    //    2. Random EYEBROW raises/lowers (translate Y + rotate)
    //    3. Random EYE MOVEMENT (eyeball looks in different directions)
    //    4. Auto LIP SYNC — random open/close jaw/mouth cycles
    //
    //  Usage: Place playhead at the start frame. Run this command.
    //         Enter the end frame in the dialog. Done.
    //
    //  Layer naming expected:
    //    Body:  rightArm, rightWrist, rightPalm, leftArm, leftWrist, leftPalm, body
    //    Eyes:  eyeBall
    //    Brows: leftEyeBrow, rightEyeBrow
    //    Mouth: jaw  (or mouth — a symbol whose internal frames represent
    //           different mouth shapes: closed, open, wide, etc.)
    // =====================================================================

    // ----------------- GLOBAL CONFIG -----------------
    var FORCE_DIRECTION = "ccw";

    // Load common config
    var cfgFile = fl.configURI + "Commands/commonVariables.jsfl";
    try { fl.runScript(cfgFile); } catch (e) {}

    var doc = fl.getDocumentDOM();
    if (!doc) { alert("No document is open!"); return; }

    var timeline = doc.getTimeline();
    var layers = timeline.layers;
    var currentFrame = timeline.currentFrame;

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

    // ----- Prompt user for frame range -----
    var input = prompt(
        "AUTO TALKING ANIMATION\n\n" +
        "Current frame (start): " + currentFrame + "\n\n" +
        "Enter the END frame number:\n" +
        "(e.g. if dialog runs frame 0→120, enter 120)",
        String(currentFrame + 120)
    );

    if (!input || input === "null") return;

    var endFrameAbsolute = parseInt(input, 10);
    if (isNaN(endFrameAbsolute) || endFrameAbsolute <= currentFrame) {
        alert("End frame must be greater than current frame (" + currentFrame + ").");
        return;
    }

    var totalFrames = endFrameAbsolute - currentFrame;

    // =====================================================================
    //  SHARED HELPERS
    // =====================================================================

    function findLayerIndex(name) {
        for (var i = 0; i < layers.length; i++) {
            if (layers[i].name && layers[i].name.toLowerCase() === name.toLowerCase()) return i;
        }
        return -1;
    }

    function ensureKeyframe(layerIndex, frameIndex) {
        try {
            timeline.setSelectedLayers(layerIndex);
            timeline.setSelectedFrames(frameIndex, frameIndex);
            var fr = layers[layerIndex].frames[frameIndex];
            if (!fr || !fr.isKeyframe) {
                timeline.insertKeyframe(frameIndex);
            }
        } catch (e) {}
    }

    function getElement(layerIndex, frameIndex) {
        try {
            var fr = layers[layerIndex].frames[frameIndex];
            if (fr && fr.elements && fr.elements.length > 0) return fr.elements[0];
        } catch (e) {}
        return null;
    }

    function createClassicTweenRange(layerIndex, start, end) {
        try {
            timeline.setSelectedLayers(layerIndex);
            timeline.setSelectedFrames(start, end);
            timeline.createMotionTween();
        } catch (e) {
            try { fl.runMenuCommand("Insert Classic Tween"); } catch (e2) {}
        }
    }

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

    // ----- Random helpers -----
    function randInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }
    function randFloat(min, max) {
        return Math.random() * (max - min) + min;
    }
    function randomChoice(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    }

    // Animate a single limb via rotation
    function animateLimb(layerName, sFrame, eFrame, degrees) {
        var idx = findLayerIndex(layerName);
        if (idx < 0) return;
        ensureKeyframe(idx, sFrame);
        ensureKeyframe(idx, eFrame);
        var elEnd = getElement(idx, eFrame);
        if (!elEnd) return;
        rotateMatrixAroundPivotConsistent(elEnd, -degrees);
        createClassicTweenRange(idx, sFrame, eFrame);
    }

    // Animate a layer via Y translation (eyebrows)
    function animateTranslateY(layerName, sFrame, eFrame, amount) {
        var idx = findLayerIndex(layerName);
        if (idx < 0) return;
        ensureKeyframe(idx, sFrame);
        ensureKeyframe(idx, eFrame);
        var el = getElement(idx, eFrame);
        if (!el) return;
        el.y += amount;
        createClassicTweenRange(idx, sFrame, eFrame);
    }

    // Animate eyeball via X/Y translation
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
    }

    // =====================================================================
    //  1. HAND / BODY GESTURE GENERATOR
    // =====================================================================

    var HAND_MIN_MOVE = Math.max(4, Math.floor(limbMoveFrames * 0.6));
    var HAND_MAX_MOVE = Math.ceil(limbMoveFrames * 1.4);
    var HAND_MIN_GAP = 3;
    var HAND_MAX_GAP = 12;
    var HAND_MIN_REST = 5;
    var HAND_MAX_REST = 20;
    var HAND_DEG_MIN_MULT = 0.5;
    var HAND_DEG_MAX_MULT = 1.3;

    var HAND_GESTURE_TYPES = ["right", "left", "right", "left", "both", "bodyOnly"];

    function generateHandGesture(gestureType, frameOffset) {
        var moveFrames = randInt(HAND_MIN_MOVE, HAND_MAX_MOVE);
        var gap = randInt(HAND_MIN_GAP, HAND_MAX_GAP);
        var degMult = randFloat(HAND_DEG_MIN_MULT, HAND_DEG_MAX_MULT);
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

        if (gestureType === "right" || gestureType === "both") {
            animateLimb("rightArm",   outStart, outEnd, handDeg);
            animateLimb("rightWrist", outStart, outEnd, wristDeg);
            animateLimb("rightPalm",  outStart, outEnd, palmDeg);
            animateLimb("rightArm",   backStart, backEnd, -handDeg);
            animateLimb("rightWrist", backStart, backEnd, -wristDeg);
            animateLimb("rightPalm",  backStart, backEnd, -palmDeg);
        }
        if (gestureType === "left" || gestureType === "both") {
            var lm = (gestureType === "both") ? randFloat(0.6, 1.0) : 1.0;
            animateLimb("leftArm",   outStart, outEnd, handDeg * lm);
            animateLimb("leftWrist", outStart, outEnd, wristDeg * lm);
            animateLimb("leftPalm",  outStart, outEnd, palmDeg * lm);
            animateLimb("leftArm",   backStart, backEnd, -handDeg * lm);
            animateLimb("leftWrist", backStart, backEnd, -wristDeg * lm);
            animateLimb("leftPalm",  backStart, backEnd, -palmDeg * lm);
        }
        // Body always sways
        var bm = (gestureType === "bodyOnly") ? randFloat(0.3, 0.7) : 1.0;
        animateLimb("body", outStart, outEnd, bodyDeg * bm);
        animateLimb("body", backStart, backEnd, -bodyDeg * bm);

        return (backEnd - currentFrame - frameOffset);
    }

    // =====================================================================
    //  2. EYEBROW GENERATOR  (random up/down Y translation + occasional rotation)
    // =====================================================================

    var BROW_MIN_MOVE  = Math.max(3, Math.floor(browFrames * 0.7));
    var BROW_MAX_MOVE  = Math.ceil(browFrames * 1.5);
    var BROW_MIN_GAP   = 8;
    var BROW_MAX_GAP   = 20;
    var BROW_MIN_REST  = 15;
    var BROW_MAX_REST  = 40;
    var BROW_AMOUNT_MIN = 0.3;
    var BROW_AMOUNT_MAX = 1.2;

    // Types: "up" = raise brows, "down" = lower brows, "rotateUp" = rotate brows up, "rotateDown"
    var BROW_TYPES = ["up", "up", "down", "rotateUp", "rotateUp", "rotateDown"];

    function generateBrowGesture(browType, frameOffset) {
        var moveF = randInt(BROW_MIN_MOVE, BROW_MAX_MOVE);
        var gap   = randInt(BROW_MIN_GAP, BROW_MAX_GAP);
        var mult  = randFloat(BROW_AMOUNT_MIN, BROW_AMOUNT_MAX);

        var outStart  = currentFrame + frameOffset;
        var outEnd    = outStart + moveF;
        var backStart = outEnd + gap;
        var backEnd   = backStart + moveF;

        if (backEnd > endFrameAbsolute) return -1;

        if (browType === "up") {
            var amt = -browMoveAmount * mult; // negative Y = up
            animateTranslateY("leftEyeBrow",  outStart, outEnd, amt);
            animateTranslateY("rightEyeBrow", outStart, outEnd, amt);
            // Return
            animateTranslateY("leftEyeBrow",  backStart, backEnd, -amt);
            animateTranslateY("rightEyeBrow", backStart, backEnd, -amt);
        }
        else if (browType === "down") {
            var amt = browMoveAmount * mult; // positive Y = down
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

    // =====================================================================
    //  3. EYE MOVEMENT GENERATOR  (random eyeball direction changes)
    // =====================================================================

    var EYE_MIN_MOVE = Math.max(3, Math.floor(eyeMoveFrames * 0.6));
    var EYE_MAX_MOVE = Math.ceil(eyeMoveFrames * 1.5);
    var EYE_MIN_HOLD = 10;  // how long the eye stays in a direction before returning
    var EYE_MAX_HOLD = 35;
    var EYE_MIN_REST = 15;
    var EYE_MAX_REST = 45;
    var EYE_AMOUNT_MIN = 0.4;
    var EYE_AMOUNT_MAX = 1.0;

    var EYE_DIRECTIONS = [
        { dx: -1, dy:  0 }, // left
        { dx:  1, dy:  0 }, // right
        { dx:  0, dy: -1 }, // up
        { dx:  0, dy:  1 }, // down
        { dx: -1, dy: -1 }, // top-left
        { dx:  1, dy: -1 }, // top-right
        { dx: -1, dy:  1 }, // bottom-left
        { dx:  1, dy:  1 }, // bottom-right
        { dx: -1, dy:  0 }, // left (weighted)
        { dx:  1, dy:  0 }, // right (weighted)
    ];

    function generateEyeGesture(frameOffset) {
        var moveF = randInt(EYE_MIN_MOVE, EYE_MAX_MOVE);
        var hold  = randInt(EYE_MIN_HOLD, EYE_MAX_HOLD);
        var mult  = randFloat(EYE_AMOUNT_MIN, EYE_AMOUNT_MAX);

        var dir = randomChoice(EYE_DIRECTIONS);
        var dx = dir.dx * eyeMoveAmount * mult;
        var dy = dir.dy * eyeMoveAmount * mult;

        var outStart  = currentFrame + frameOffset;
        var outEnd    = outStart + moveF;
        var backStart = outEnd + hold;
        var backEnd   = backStart + moveF;

        if (backEnd > endFrameAbsolute) return -1;

        // Move to direction
        animateEyeXY("eyeBall", outStart, outEnd, dx, dy);
        // Return to center
        animateEyeXY("eyeBall", backStart, backEnd, -dx, -dy);

        return (backEnd - currentFrame - frameOffset);
    }

    // =====================================================================
    //  4. LIP SYNC / MOUTH GENERATOR
    //     Sets the "jaw" (or "mouth") symbol's firstFrame to random
    //     mouth shape frames within the symbol, simulating talking.
    //
    //     This works by inserting keyframes on the mouth/jaw layer and
    //     changing which internal frame of the symbol is displayed,
    //     cycling through open/closed shapes.
    //
    //     Expected: The jaw/mouth symbol has multiple internal frames:
    //       Frame 0 = closed
    //       Frame 1 = slightly open
    //       Frame 2 = open
    //       Frame 3 = wide open
    //       (etc. — whatever mouth shapes you have)
    // =====================================================================

    // Try to find the mouth/jaw layer (try multiple names)
    var MOUTH_LAYER_NAMES = ["jaw", "mouth", "lips", "Jaw", "Mouth"];
    var mouthLayerIdx = -1;
    var mouthLayerName = "";
    for (var m = 0; m < MOUTH_LAYER_NAMES.length; m++) {
        var idx = findLayerIndex(MOUTH_LAYER_NAMES[m]);
        if (idx >= 0) {
            mouthLayerIdx = idx;
            mouthLayerName = MOUTH_LAYER_NAMES[m];
            break;
        }
    }

    // Detect how many internal frames the mouth symbol has
    var mouthMaxFrames = 0;
    if (mouthLayerIdx >= 0) {
        try {
            var mouthEl = getElement(mouthLayerIdx, currentFrame);
            if (mouthEl && mouthEl.libraryItem && mouthEl.libraryItem.timeline) {
                mouthMaxFrames = mouthEl.libraryItem.timeline.frameCount;
            }
        } catch (e) {}
    }

    // Lip sync timing config
    var LIP_MIN_HOLD = 2;  // min frames to hold a mouth shape
    var LIP_MAX_HOLD = 5;  // max frames to hold a mouth shape
    // Weighted mouth shapes: more likely to be slightly open or open, less likely wide
    // Frame 0 = closed (appears between words)
    // Higher frames = more open

    function generateLipSync() {
        if (mouthLayerIdx < 0 || mouthMaxFrames < 2) {
            fl.trace("  [LipSync] No jaw/mouth layer found or symbol has < 2 frames. Skipping.");
            return 0;
        }

        var cursor = 0;
        var lipCount = 0;
        var maxLipCycles = 2000; // safety

        // Build weighted shape array based on available frames
        // More weight on "slightly open" and "open", less on "closed" and "wide"
        var shapes = [];
        for (var f = 0; f < mouthMaxFrames; f++) {
            // Weight: closed(1), slightly open(3), open(3), wide(1), etc.
            var weight;
            if (f === 0) weight = 2;                             // closed — moderate (pauses between words)
            else if (f === mouthMaxFrames - 1) weight = 1;       // widest — rare
            else weight = 3;                                      // middle shapes — most common
            for (var w = 0; w < weight; w++) {
                shapes.push(f);
            }
        }

        while (cursor < totalFrames && lipCount < maxLipCycles) {
            var holdFrames = randInt(LIP_MIN_HOLD, LIP_MAX_HOLD);
            var absFrame = currentFrame + cursor;

            if (absFrame + holdFrames > endFrameAbsolute) break;

            // Pick a random mouth shape
            var shape = randomChoice(shapes);

            // Insert keyframe and set the symbol's firstFrame
            ensureKeyframe(mouthLayerIdx, absFrame);
            var el = getElement(mouthLayerIdx, absFrame);
            if (el) {
                try {
                    el.firstFrame = shape;
                } catch (e) {}
            }

            cursor += holdFrames;
            lipCount++;
        }

        // Ensure mouth is closed at the very end
        if (endFrameAbsolute - 1 >= currentFrame) {
            ensureKeyframe(mouthLayerIdx, endFrameAbsolute - 1);
            var elEnd = getElement(mouthLayerIdx, endFrameAbsolute - 1);
            if (elEnd) {
                try { elEnd.firstFrame = 0; } catch (e) {}
            }
        }

        return lipCount;
    }

    // =====================================================================
    //  MAIN EXECUTION — Run all systems in parallel across the frame range
    // =====================================================================

    fl.trace("===================================================");
    fl.trace("  AUTO TALKING ANIMATION");
    fl.trace("  Range: frame " + currentFrame + " → " + endFrameAbsolute + " (" + totalFrames + " frames)");
    fl.trace("===================================================");

    // --- 1. Hand/Body Gestures ---
    var handCursor = 0;
    var handCount = 0;
    while (handCursor < totalFrames && handCount < 500) {
        var type = randomChoice(HAND_GESTURE_TYPES);
        var consumed = generateHandGesture(type, handCursor);
        if (consumed < 0) break;
        handCount++;
        handCursor += consumed + randInt(HAND_MIN_REST, HAND_MAX_REST);
    }
    fl.trace("  ✋ Hand/Body gestures: " + handCount);

    // --- 2. Eyebrow Movement ---
    var browCursor = randInt(5, 15); // start brows slightly offset from hands
    var browCount = 0;
    while (browCursor < totalFrames && browCount < 200) {
        var bt = randomChoice(BROW_TYPES);
        var consumed = generateBrowGesture(bt, browCursor);
        if (consumed < 0) break;
        browCount++;
        browCursor += consumed + randInt(BROW_MIN_REST, BROW_MAX_REST);
    }
    fl.trace("  🤨 Eyebrow gestures: " + browCount);

    // --- 3. Eye Movement ---
    var eyeCursor = randInt(10, 25); // offset so eyes don't all move at once
    var eyeCount = 0;
    while (eyeCursor < totalFrames && eyeCount < 200) {
        var consumed = generateEyeGesture(eyeCursor);
        if (consumed < 0) break;
        eyeCount++;
        eyeCursor += consumed + randInt(EYE_MIN_REST, EYE_MAX_REST);
    }
    fl.trace("  👀 Eye movements: " + eyeCount);

    // --- 4. Lip Sync ---
    var lipCount = generateLipSync();
    fl.trace("  👄 Lip sync keyframes: " + lipCount);

    fl.trace("===================================================");
    fl.trace("  COMPLETE!");
    fl.trace("===================================================");

    // Summary alert
    var summary = "Auto Talking Animation Complete!\n\n" +
        "Frame range: " + currentFrame + " → " + endFrameAbsolute + "\n\n" +
        "✋ Hand/Body gestures: " + handCount + "\n" +
        "🤨 Eyebrow movements: " + browCount + "\n" +
        "👀 Eye movements: " + eyeCount + "\n" +
        "👄 Lip sync keyframes: " + lipCount + "\n";

    if (mouthLayerIdx < 0) {
        summary += "\n⚠️ No jaw/mouth layer found.\n" +
            "Add a layer named 'jaw' or 'mouth' with a\n" +
            "multi-frame symbol for auto lip sync.";
    } else if (mouthMaxFrames < 2) {
        summary += "\n⚠️ Mouth symbol has only " + mouthMaxFrames + " frame(s).\n" +
            "Add more mouth shape frames to the symbol\n" +
            "for varied lip sync.";
    }

    summary += "\n\nCheck Output panel for details.";
    alert(summary);
})();
