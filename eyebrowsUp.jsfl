(function main() {
    var file = fl.configURI + "Commands/commonVariables.jsfl";
    try { fl.runScript(file); } catch (e) {}

    var doc = fl.getDocumentDOM();
    if (!doc) {
        alert("No document is open!");
        return;
    }

    var timeline = doc.getTimeline();
    var layers = timeline.layers;
    var startFrame = timeline.currentFrame; // <<-- start at playhead

    var moveFrames = 8;

    var browFrames = (typeof CONFIG !== "undefined" && CONFIG.browFrames) ? CONFIG.browFrames : 6;
    var browMoveAmount = (typeof CONFIG !== "undefined" && typeof CONFIG.browMoveAmount !== "undefined") ? -CONFIG.browMoveAmount : -6;

    // delay between forward end and reverse start
    var delayFrames = (typeof CONFIG !== "undefined" && CONFIG.browDelayFrames) ? CONFIG.browDelayFrames : 6;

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


    function animateEyeBrowsUpThenDown(browLayerName) {
        var idx = findLayerIndex(browLayerName);
        if (idx < 0) return;

        // The script follows your original timing:
        // forward: from browStart -> browStart + browFrames
        var browStart = startFrame ;
        var forwardEnd = browStart + browFrames;

        ensureKeyframe(idx, browStart);
        ensureKeyframe(idx, forwardEnd);

        var browEndEl = getElement(idx, forwardEnd);
        if (!browEndEl) return;
        // move up (browMoveAmount is negative for up)
        browEndEl.y += browMoveAmount;

        createClassicTweenRange(idx, browStart, forwardEnd);

        // ---- reverse after delay ----
        var reverseStart = forwardEnd + delayFrames;
        var reverseEnd = reverseStart + browFrames;

        ensureKeyframe(idx, reverseStart);
        ensureKeyframe(idx, reverseEnd);

        var browRevEndEl = getElement(idx, reverseEnd);
        if (!browRevEndEl) return;
        // move back down by the opposite amount
        browRevEndEl.y -= browMoveAmount; // subtract because browMoveAmount is negative

        createClassicTweenRange(idx, reverseStart, reverseEnd);
    }

    animateEyeBrowsUpThenDown("leftEyeBrow");
    animateEyeBrowsUpThenDown("rightEyeBrow");

    // alert("Eyebrows lifted and returned (classic tweens) starting at frame " + startFrame);
})();
