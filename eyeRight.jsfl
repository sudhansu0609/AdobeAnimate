(function main() {
    var file = fl.configURI + "Commands/commonVariables.jsfl";
    try { fl.runScript(file); } catch (e) {}

    var doc = fl.getDocumentDOM();
    if (!doc) {
        alert("No document open!");
        return;
    }

    var timeline = doc.getTimeline();
    var layers = timeline.layers;
    var startFrame = timeline.currentFrame;

    // Safety check for CONFIG variables
    var moveFrames = (typeof CONFIG !== "undefined" && CONFIG.moveFrames) ? CONFIG.moveFrames : 6;
    var moveAmount = (typeof CONFIG !== "undefined" && typeof CONFIG.moveAmount !== "undefined") ? CONFIG.moveAmount : 8;

    function findLayerIndex(layerName) {
        for (var i = 0; i < layers.length; i++) {
            if ((layers[i].name || "").toLowerCase() === layerName.toLowerCase()) return i;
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

    // UPDATED: Learned from eyebrow script for robust Classic Tweens
    function createClassicTweenRange(layerIndex, start, end) {
        try {
            timeline.setSelectedLayers(layerIndex);
            // Select the span. Note: start to end index
            timeline.setSelectedFrames(start, end);
            timeline.createMotionTween(); 
        } catch (e) {
            try { 
                // Reliable fallback for modern Animate versions
                fl.runMenuCommand("Insert Classic Tween"); 
            } catch (e2) {}
        }
    }

    function animateEyes(layerName, direction, amount) {
        var idx = findLayerIndex(layerName);
        if (idx < 0) {
            fl.trace("Layer not found: " + layerName);
            return;
        }

        var start = startFrame;
        var end = startFrame + moveFrames;

        // 1. Set the boundary keyframes
        ensureKeyframe(idx, start);
        ensureKeyframe(idx, end);

        // 2. Get the eye at the destination frame
        var el = getElement(idx, end);
        if (!el) return;

        // 3. Movement Logic
        switch (direction) {
            case "right":         el.x += amount; break;
            case "left":          el.x -= amount; break;
            case "up":            el.y -= amount; break;
            case "down":          el.y += amount; break;
            case "rightUpCorner": el.y -= amount; el.x += amount; break;
            case "rightDownCorner": el.y += amount; el.x += amount; break;
            case "leftUpCorner":  el.y -= amount; el.x -= amount; break;
            case "leftDownCorner": el.y += amount; el.x -= amount; break;
        }

        // 4. APPLY CLASSIC TWEEN
        createClassicTweenRange(idx, start, end);
    }

    // 👇 Executes right movement
    animateEyes("eyeBall", "right", moveAmount);

})();