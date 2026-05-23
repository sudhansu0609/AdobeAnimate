(function main() {
    var file = fl.configURI + "Commands/commonVariables.jsfl";
    try { fl.runScript(file); } catch (e) {}

    var doc = fl.getDocumentDOM();
    if (!doc) { alert("No document is open!"); return; }

    var timeline = doc.getTimeline();
    var layers = timeline.layers;
    var startFrame = timeline.currentFrame; // start at playhead

    var moveFrames = 10;

    var browFrames = (typeof CONFIG !== "undefined" && CONFIG.browFrames) ? CONFIG.browFrames : 6;
    // note: previous scripts used -CONFIG.browMoveAmount for up; here we use positive to go down
    var browMoveAmount = (typeof CONFIG !== "undefined" && typeof CONFIG.browMoveAmount !== "undefined") ? CONFIG.browMoveAmount : 8;

    // delay between forward (down) end and reverse start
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

    // Down then up: forward = down, reverse = back up
    function eyebrowDownThenUp(layerName) {
        var idx = findLayerIndex(layerName);
        if (idx < 0) {
            fl.trace("Layer not found: " + layerName);
            return { ok: false, reason: "not found" };
        }

        // forward timing
        var browStart = startFrame;
        var forwardEnd = browStart + browFrames;

        ensureKeyframe(idx, browStart);
        ensureKeyframe(idx, forwardEnd);

        var browEndEl = getElement(idx, forwardEnd);
        if (!browEndEl) {
            fl.trace("No forward-end element for " + layerName + " at frame " + forwardEnd);
            return { ok: false, reason: "no forward end element" };
        }

        // move down (positive y moves down)
        browEndEl.y += browMoveAmount;
        createClassicTweenRange(idx, browStart, forwardEnd);

        // reverse timing (after delay)
        var reverseStart = forwardEnd + delayFrames;
        var reverseEnd = reverseStart + browFrames;

        ensureKeyframe(idx, reverseStart);
        ensureKeyframe(idx, reverseEnd);

        var browRevEndEl = getElement(idx, reverseEnd);
        if (!browRevEndEl) {
            fl.trace("No reverse-end element for " + layerName + " at frame " + reverseEnd);
            return { ok: false, reason: "no reverse end element" };
        }

        // move back up by same amount (subtract because we previously added)
        browRevEndEl.y -= browMoveAmount;
        createClassicTweenRange(idx, reverseStart, reverseEnd);

        return { ok: true };
    }

    var left = eyebrowDownThenUp("leftEyeBrow");
    var right = eyebrowDownThenUp("rightEyeBrow");

    //alert("Eyebrows: down then up applied. Left: " + (left.ok ? "OK" : left.reason) + "; Right: " + (right.ok ? "OK" : right.reason));
})();
