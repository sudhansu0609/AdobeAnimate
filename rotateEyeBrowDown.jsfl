(function main() {
    var file = fl.configURI + "Commands/commonVariables.jsfl";
    try { fl.runScript(file); } catch(e) {}

    var doc = fl.getDocumentDOM();
    if (!doc) {
        alert("No document is open!");
        return;
    }

    var timeline = doc.getTimeline();
    var layers = timeline.layers;
    var startFrame = timeline.currentFrame;

    var moveFrames = (typeof CONFIG !== "undefined" && CONFIG.browFrames) ? CONFIG.browFrames : 6;
    var browMoveDegrees = (typeof CONFIG !== "undefined" && CONFIG.browMoveAmount) ? CONFIG.browMoveAmount : 8;
    // keep same sign convention you used earlier: invert move amount for how you want it to appear
    var browMoveAmount = -browMoveDegrees;

    var delayFrames = 25; // reverse pass delay (same as your limb script)

    // ------------------ Helpers ------------------

    function findLayerIndex(layerName) {
        for (var i = 0; i < layers.length; i++) {
            try {
                if ((layers[i].name || "").toLowerCase() === layerName.toLowerCase()) return i;
            } catch (e) {}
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

    // ✅ Rotate around pivot correctly (same as your limb code)
    function rotateMatrixAroundPivot(el, degrees) {
        if (!el) return;

        var pivot = el.getTransformationPoint();
        if (!pivot) pivot = { x: 0, y: 0 };

        var m = el.matrix;
        if (!m) return;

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

    // ------------------ Animator (eyebrows) ------------------

    function animateBrow(layerName, frames, degrees, offset) {
        var idx = findLayerIndex(layerName);
        if (idx < 0) {
            //fl.trace("Layer not found: " + layerName);
            return;
        }

        var sFrame = startFrame + (offset || 0);
        var eFrame = sFrame + frames;

        ensureKeyframe(idx, sFrame);
        ensureKeyframe(idx, eFrame);

        var el = getElement(idx, eFrame);
        if (!el) {
            //fl.trace("No element found on " + layerName + " at frame " + eFrame);
            return;
        }

        rotateMatrixAroundPivot(el, degrees);
        createClassicTweenRange(idx, sFrame, eFrame);
        ////fl.trace("Animated " + layerName + " by " + degrees + " from " + sFrame + " to " + eFrame);
    }

    // ------------------ Run (forward + reverse) ------------------

    // Forward pass
    animateBrow("leftEyeBrow", moveFrames, browMoveAmount, 0);
    animateBrow("rightEyeBrow", moveFrames, browMoveAmount, 0);

    // Reverse pass after delay
    animateBrow("leftEyeBrow", moveFrames, -browMoveAmount, delayFrames);
    animateBrow("rightEyeBrow", moveFrames, -browMoveAmount, delayFrames);

    //alert("Eyebrow classic tweens added (forward + reverse) starting at frame " + startFrame);
})();
