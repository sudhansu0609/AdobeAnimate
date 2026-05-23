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

    // Mapping CONFIG variables with safety fallbacks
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

    // LEARNED FROM EYEBROW SCRIPT: The robust way to create a Classic Tween span
    function createClassicTweenRange(layerIndex, start, end) {
        try {
            timeline.setSelectedLayers(layerIndex);
            timeline.setSelectedFrames(start, end);
            // This method creates a tween span; behavior depends on Animate version
            timeline.createMotionTween(); 
        } catch (e) {
            try { 
                // Reliable fallback for modern Adobe Animate versions (purple arrow)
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

        // 2. Target the element at the destination frame
        var el = getElement(idx, end);
        if (!el) return;

        // 3. Movement Logic for Bottom Right
        switch (direction) {
            case "rightDownCorner":
                  el.y += amount; // Move Down (Positive Y)
                  el.x += amount; // Move Right (Positive X)
                break;
            case "left":          el.x -= amount; break;
            case "right":         el.x += amount; break;
            case "up":            el.y -= amount; break;
            case "down":          el.y += amount; break;
            case "rightUpCorner": el.y -= amount; el.x += amount; break;
            case "leftUpCorner":  el.y -= amount; el.x -= amount; break;
            case "leftDownCorner": el.y += amount; el.x -= amount; break;
            case "center":        el.x = 0; el.y = 0; break;
        }

        // 4. Create the purple Classic Tween span
        createClassicTweenRange(idx, start, end);
    }

    // 👇 Executes the Bottom Right movement
    animateEyes("eyeBall", "rightDownCorner", moveAmount);

})();