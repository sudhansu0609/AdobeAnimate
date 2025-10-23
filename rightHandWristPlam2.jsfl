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
    var bodyMoveFrames = moveFrames;
    var wristMoveFrames = moveFrames;
    var palmMoveFrames = moveFrames;

    var handSwayDegrees = CONFIG.handSwayDegrees;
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



// example usage: layer 0, frames 0..24, rotate 3 full counterclockwise turns
//createClassicTweenRange(0, 0, 24);


    // ✅ Rotate around pivot correctly
    function rotateMatrixAroundPivot(el, degrees) {
        if (!el) return;

        var pivot = el.getTransformationPoint();
        if (!pivot) pivot = { x: 0, y: 0 };

        var m = el.matrix;
        if (m.a < 0) {
            degrees = -degrees;
        }

        var rad = degrees * Math.PI / 180;
        var cos = Math.cos(rad);
        var sin = Math.sin(rad);

        var px = pivot.x * m.a + pivot.y * m.c + m.tx;
        var py = pivot.x * m.b + pivot.y * m.d + m.ty;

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
    }

    // ------------------ Animator ------------------

    function animateLimb(layerName, frames, degrees, offset) {
        var idx = findLayerIndex(layerName);
        if (idx < 0) return;

        var sFrame = startFrame + (offset || 0);

        ensureKeyframe(idx, sFrame);
        ensureKeyframe(idx, sFrame + frames);

        var el = getElement(idx, sFrame + frames);
        if (!el) return;

        rotateMatrixAroundPivot(el, degrees);
        createClassicTweenRange(idx, sFrame, sFrame + frames);
    }

    // ------------------ Run ------------------

    //Pass 1 (forward sway)
    animateLimb("rightArm", handMoveFrames, -handSwayDegrees, 0);
    animateLimb("rightWrist", wristMoveFrames, -wristSwayDegrees, 0);
    animateLimb("rightPalm", palmMoveFrames, -palmSwayDegrees, 0);
    animateLimb("body", bodyMoveFrames, bodySwayDegrees, 0);

    // Pass 2 (reverse sway, after delay)
    animateLimb("rightArm", handMoveFrames, handSwayDegrees, delayFrames);
    animateLimb("rightWrist", wristMoveFrames, -wristSwayDegrees, delayFrames);
    animateLimb("rightPalm", palmMoveFrames, -palmSwayDegrees, delayFrames);
    animateLimb("body", bodyMoveFrames, -bodySwayDegrees, delayFrames);
    
    // //raja
    // animateLimb("rightArm", handMoveFrames, -handSwayDegrees, 0);
    // animateLimb("rightWrist", wristMoveFrames, -wristSwayDegrees, 0);
    // animateLimb("rightPalm", palmMoveFrames, -palmSwayDegrees, 0);
    // animateLimb("body", bodyMoveFrames, -bodySwayDegrees, 0);

    // // Pass 2 (reverse sway, after delay)
    // animateLimb("rightArm", handMoveFrames, handSwayDegrees, delayFrames);
    // animateLimb("rightWrist", wristMoveFrames, -wristSwayDegrees, delayFrames);
    // animateLimb("rightPalm", palmMoveFrames, palmSwayDegrees, delayFrames);
    // animateLimb("body", bodyMoveFrames, bodySwayDegrees, delayFrames);


    //alert("Right-side animation added: forward + reverse, starting at frame " + startFrame);
})();
