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

    // CONFIG Variable mapping
    var moveFrames = (typeof CONFIG !== "undefined" && CONFIG.moveFrames) ? CONFIG.moveFrames : 6;
    // Using moveAmountlESS as requested, with a fallback to 4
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

    // Robust Classic Tween logic learned from your eyebrow script
    function createClassicTweenRange(layerIndex, start, end) {
        try {
            timeline.setSelectedLayers(layerIndex);
            timeline.setSelectedFrames(start, end);
            // This method creates the tween span
            timeline.createMotionTween(); 
        } catch (e) {
            try { 
                // Reliable fallback for modern Adobe Animate versions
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

        // 1. Create boundary keyframes
        ensureKeyframe(idx, start);
        ensureKeyframe(idx, end);

        // 2. Target the element at the destination frame
        var el = getElement(idx, end);
        if (!el) return;

        // 3. Movement Logic for Top Left
        switch (direction) {
            case "leftUpCorner":
                  el.y -= amount; // Move Up
                  el.x -= amount; // Move Left
                break;
            case "left":          el.x -= amount; break;
            case "right":         el.x += amount; break;
            case "up":            el.y -= amount; break;
            case "down":          el.y += amount; break;
            case "rightUpCorner": el.y -= amount; el.x += amount; break;
            case "rightDownCorner": el.y += amount; el.x += amount; break;
            case "leftDownCorner": el.y += amount; el.x -= amount; break;
        }

        // 4. Apply the Classic Tween
        createClassicTweenRange(idx, start, end);
    }

    // 👇 Executes movement to Top Left
    animateEyes("eyeBall", "leftUpCorner", moveAmount);

})();