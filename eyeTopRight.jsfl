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

    // Mapping CONFIG variables with fallbacks
    var moveFrames = (typeof CONFIG !== "undefined" && CONFIG.moveFrames) ? CONFIG.moveFrames : 6;
    var moveAmount = (typeof CONFIG !== "undefined" && typeof CONFIG.moveAmountlESS !== "undefined") ? CONFIG.moveAmountlESS : 4;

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

    // UPDATED: Robust Classic Tween logic (learned from eyebrow script)
    function createClassicTweenRange(layerIndex, start, end) {
        try {
            timeline.setSelectedLayers(layerIndex);
            timeline.setSelectedFrames(start, end);
            // This method creates the tween span in many versions
            timeline.createMotionTween(); 
        } catch (e) {
            try { 
                // Modern Animate fallback for a true Classic Tween (purple arrow)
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

        // 1. Establish keyframes
        ensureKeyframe(idx, start);
        ensureKeyframe(idx, end);

        // 2. Target the destination element
        var el = getElement(idx, end);
        if (!el) return;

        // 3. Coordinate Logic for Top Right
        switch (direction) {
            case "rightUpCorner":
                  el.y -= amount; // Move Up (Negative Y)
                  el.x += amount; // Move Right (Positive X)
                break;
            case "left":          el.x -= amount; break;
            case "right":         el.x += amount; break;
            case "up":            el.y -= amount; break;
            case "down":          el.y += amount; break;
            case "leftUpCorner":  el.y -= amount; el.x -= amount; break;
            case "rightDownCorner": el.y += amount; el.x += amount; break;
            case "leftDownCorner": el.y += amount; el.x -= amount; break;
        }

        // 4. Create the purple Classic Tween span
        createClassicTweenRange(idx, start, end);
    }

    // 👇 Call for Top Right movement
    animateEyes("eyeBall", "rightUpCorner", moveAmount);

})();