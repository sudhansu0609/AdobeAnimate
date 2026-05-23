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

    // Safety checks for CONFIG variables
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

    // LEARNED FROM EYEBROW SCRIPT: The most robust way to create a Classic Tween
    function createClassicTweenRange(layerIndex, start, end) {
        try {
            timeline.setSelectedLayers(layerIndex);
            timeline.setSelectedFrames(start, end);
            // This attempts to create the motion/classic tween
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

        // 1. Establish the keyframes
        ensureKeyframe(idx, start);
        ensureKeyframe(idx, end);

        // 2. Get the element at the destination frame
        var el = getElement(idx, end);
        if (!el) return;

        // 3. Movement Logic for Center
        switch (direction) {
            case "center":
                  // Setting local coordinates back to 0,0 (Resetting to center)
                  el.x = 0;
                  el.y = 0;
                break;
            case "left":          el.x -= amount; break;
            case "right":         el.x += amount; break;
            case "up":            el.y -= amount; break;
            case "down":          el.y += amount; break;
            case "rightUpCorner": el.y -= amount; el.x += amount; break;
            case "rightDownCorner": el.y += amount; el.x += amount; break;
            case "leftUpCorner":  el.y -= amount; el.x -= amount; break;
            case "leftDownCorner": el.y += amount; el.x -= amount; break;
        }

        // 4. Create the purple Classic Tween span
        createClassicTweenRange(idx, start, end);
    }

    // 👇 Executes the Center movement
    animateEyes("eyeBall", "center", moveAmount);

})();