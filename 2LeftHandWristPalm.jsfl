// (function main() {
//     var file = fl.configURI + "Commands/commonVariables.jsfl";
//     fl.runScript(file);
//     var doc = fl.getDocumentDOM();
//     if (!doc) {
//         alert("No document is open!");
//         return;
//     }

//     var timeline = doc.getTimeline();
//     var layers = timeline.layers;
//     var startFrame = timeline.currentFrame;

//     var moveFrames = CONFIG.limbMoveFrames;
//     var handMoveFrames = moveFrames;
//     var handSwayDegrees = CONFIG.handSwayDegrees;
//     var bodyMoveFrames = moveFrames;
//     var wristMoveFrames = moveFrames;
//     var palmMoveFrames = moveFrames;
//     var wristSwayDegrees = CONFIG.wristSwayDegrees;
//     var palmSwayDegrees = -CONFIG.palmSwayDegrees;
//     var bodySwayDegrees = CONFIG.bodySwayDegrees;

//     // ------------------ Helpers ------------------

//     function findLayerIndex(layerName) {
//         for (var i = 0; i < layers.length; i++) {
//             if (layers[i].name.toLowerCase() === layerName.toLowerCase()) return i;
//         }
//         return -1;
//     }

//     function ensureKeyframe(layerIndex, frameIndex) {
//         timeline.setSelectedLayers(layerIndex);
//         timeline.setSelectedFrames(frameIndex, frameIndex);
//         var fr = layers[layerIndex].frames[frameIndex];
//         if (!fr || !fr.isKeyframe) {
//             timeline.insertKeyframe(frameIndex);
//         }
//     }

//     function getElement(layerIndex, frameIndex) {
//         var fr = layers[layerIndex].frames[frameIndex];
//         if (fr && fr.elements && fr.elements.length > 0) return fr.elements[0];
//         return null;
//     }

//     function createClassicTweenRange(layerIndex, start, end) {
//         timeline.setSelectedLayers(layerIndex);
//         timeline.setSelectedFrames(start, end);
//         timeline.createMotionTween();
//     }

//     // ✅ Rotate around pivot correctly
//     function rotateMatrixAroundPivot(el, degrees) {
//         if (!el) return;

//         var pivot = el.getTransformationPoint();
//         if (!pivot) pivot = { x: 0, y: 0 };

//         var m = el.matrix;

//         // Flip aware
//         if (m.a < 0) {
//             degrees = -degrees;
//         }

//         var rad = degrees * Math.PI / 180;
//         var cos = Math.cos(rad);
//         var sin = Math.sin(rad);

//         // Convert pivot (local → stage coords)
//         var px = pivot.x * m.a + pivot.y * m.c + m.tx;
//         var py = pivot.x * m.b + pivot.y * m.d + m.ty;

//         // Save original matrix parts
//         var a = m.a, b = m.b, c = m.c, d = m.d, tx = m.tx, ty = m.ty;

//         // Translate so pivot at origin
//         tx -= px;
//         ty -= py;

//         // Rotate
//         var newA = a * cos - b * sin;
//         var newB = a * sin + b * cos;
//         var newC = c * cos - d * sin;
//         var newD = c * sin + d * cos;

//         // Translate back
//         m.a = newA;
//         m.b = newB;
//         m.c = newC;
//         m.d = newD;
//         m.tx = tx * cos - ty * sin + px;
//         m.ty = tx * sin + ty * cos + py;

//         el.matrix = m;
//     }

//     // ------------------ Animator ------------------

//     function animateLimb(layerName, frames, degrees) {
//         var idx = findLayerIndex(layerName);
//         if (idx < 0) {
//             fl.trace("Layer not found: " + layerName);
//             return;
//         }

//         ensureKeyframe(idx, startFrame);
//         ensureKeyframe(idx, startFrame + frames);

//         var el = getElement(idx, startFrame + frames);
//         if (!el) {
//             fl.trace("No element found on " + layerName);
//             return;
//         }

//         rotateMatrixAroundPivot(el, degrees);
//         createClassicTweenRange(idx, startFrame, startFrame + frames);
//         fl.trace("Animated " + layerName + " by " + degrees);
//     }

//     // ------------------ Run ------------------

//     // animateLimb("rightArm", handMoveFrames, handSwayDegrees);

//     // animateLimb("rightWrist", wristMoveFrames, wristSwayDegrees);
//     animateLimb("body", bodyMoveFrames, bodySwayDegrees);

//     // Uncomment for left side
//     animateLimb("leftArm", handMoveFrames, handSwayDegrees);

//     animateLimb("leftWrist", wristMoveFrames, wristSwayDegrees);
//     animateLimb("leftPalm", palmMoveFrames, palmSwayDegrees);
//     // animateLimb("rightPalm", palmMoveFrames, palmSwayDegrees);

//     alert("Animation added starting at frame " + startFrame);
// })();
(function main() {
    var file = fl.configURI + "Commands/commonVariables.jsfl";
    fl.runScript(file);
    var doc = fl.getDocumentDOM();
    if (!doc) {
        alert("No document is open!");
        return;
    }

    var timeline = doc.getTimeline();
    var layers = timeline.layers;
    var startFrame = timeline.currentFrame;

    var moveFrames = CONFIG.limbMoveFrames;
    var handMoveFrames = moveFrames;
    var handSwayDegrees = CONFIG.handSwayDegrees;
    var bodyMoveFrames = moveFrames;
    var wristMoveFrames = moveFrames;
    var palmMoveFrames = moveFrames;
    var wristSwayDegrees = CONFIG.wristSwayDegrees;
    var palmSwayDegrees = -CONFIG.palmSwayDegrees; // forward pass palm sway
    var bodySwayDegrees = CONFIG.bodySwayDegrees;

    var delayFrames = 25; // number of frames before reverse starts

    // ------------------ Helpers ------------------

    function findLayerIndex(layerName) {
        for (var i = 0; i < layers.length; i++) {
            if (layers[i].name.toLowerCase() === layerName.toLowerCase()) return i;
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
        if (fr && fr.elements && fr.elements.length > 0) return fr.elements[0];
        return null;
    }

    function createClassicTweenRange(layerIndex, start, end) {
        timeline.setSelectedLayers(layerIndex);
        timeline.setSelectedFrames(start, end);
        timeline.createMotionTween();
    }

    // ✅ Rotate around pivot correctly
    function rotateMatrixAroundPivot(el, degrees) {
        if (!el) return;

        var pivot = el.getTransformationPoint();
        if (!pivot) pivot = { x: 0, y: 0 };

        var m = el.matrix;

        // Flip aware
        if (m.a < 0) {
            degrees = -degrees;
        }

        var rad = degrees * Math.PI / 180;
        var cos = Math.cos(rad);
        var sin = Math.sin(rad);

        // Convert pivot (local → stage coords)
        var px = pivot.x * m.a + pivot.y * m.c + m.tx;
        var py = pivot.x * m.b + pivot.y * m.d + m.ty;

        // Save original matrix parts
        var a = m.a, b = m.b, c = m.c, d = m.d, tx = m.tx, ty = m.ty;

        // Translate so pivot at origin
        tx -= px;
        ty -= py;

        // Rotate
        var newA = a * cos - b * sin;
        var newB = a * sin + b * cos;
        var newC = c * cos - d * sin;
        var newD = c * sin + d * cos;

        // Translate back
        m.a = newA;
        m.b = newB;
        m.c = newC;
        m.d = newD;
        m.tx = tx * cos - ty * sin + px;
        m.ty = tx * sin + ty * cos + py;

        el.matrix = m;
    }

    // ------------------ Animator ------------------

    function animateLimb(layerName, frames, degrees, offset) {
        var idx = findLayerIndex(layerName);
        if (idx < 0) {
            fl.trace("Layer not found: " + layerName);
            return;
        }

        var sFrame = startFrame + (offset || 0);

        ensureKeyframe(idx, sFrame);
        ensureKeyframe(idx, sFrame + frames);

        var el = getElement(idx, sFrame + frames);
        if (!el) {
            fl.trace("No element found on " + layerName);
            return;
        }

        rotateMatrixAroundPivot(el, degrees);
        createClassicTweenRange(idx, sFrame, sFrame + frames);
        //fl.trace("Animated " + layerName + " by " + degrees + " at offset " + (offset || 0));
    }

    // ------------------ Run ------------------

    // Pass 1 (forward sway)
    animateLimb("leftArm", handMoveFrames, -handSwayDegrees, 0);
    animateLimb("leftWrist", wristMoveFrames, -wristSwayDegrees, 0);
    animateLimb("leftPalm", palmMoveFrames, -palmSwayDegrees, 0);
    animateLimb("body", bodyMoveFrames, -bodySwayDegrees, 0);

    // Pass 2 (reverse sway, after delay)
    animateLimb("leftArm", handMoveFrames, handSwayDegrees, delayFrames);
    animateLimb("leftWrist", wristMoveFrames, wristSwayDegrees, delayFrames);
    animateLimb("leftPalm", palmMoveFrames, palmSwayDegrees, delayFrames);
    animateLimb("body", bodyMoveFrames, bodySwayDegrees, delayFrames);

    //alert("Animation added: forward + reverse, starting at frame " + startFrame);
})();
