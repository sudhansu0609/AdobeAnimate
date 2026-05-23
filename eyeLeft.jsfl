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

    // Pull from CONFIG or use defaults to prevent errors
    var moveFrames = (typeof CONFIG !== "undefined" && CONFIG.moveFrames) ? CONFIG.moveFrames : 5;
    var moveAmount = (typeof CONFIG !== "undefined" && typeof CONFIG.moveAmount !== "undefined") ? CONFIG.moveAmount : 6;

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

    // UPDATED: Using the eyebrow script's robust tween logic
    function createClassicTweenRange(layerIndex, start, end) {
        try {
            timeline.setSelectedLayers(layerIndex);
            // Select the range minus 1 for the tween span
            timeline.setSelectedFrames(start, end);
            timeline.createMotionTween();
        } catch (e) {
            try { 
                fl.runMenuCommand("Insert Classic Tween"); 
            } catch (e2) {}
        }
    }

    function animateEyes(layerName, direction, amount) {
        var idx = findLayerIndex(layerName);
        if (idx < 0) {
            // Using trace instead of alert to keep the flow smooth
            fl.trace("Layer not found: " + layerName);
            return;
        }

        var start = startFrame;
        var end = startFrame + moveFrames;

        // 1. Create start and end keyframes
        ensureKeyframe(idx, start);
        ensureKeyframe(idx, end);

        // 2. Get the element at the destination frame
        var el = getElement(idx, end);
        if (!el) return;

        // 3. Move the eye
        switch (direction) {
            case "left":          el.x -= amount; break;
            case "right":         el.x += amount; break;
            case "up":            el.y -= amount; break;
            case "down":          el.y += amount; break;
            case "rightUpCorner": el.y -= amount; el.x += amount; break;
            case "rightDownCorner": el.y += amount; el.x += amount; break;
            case "leftUpCorner": el.y -= amount; el.x -= amount; break;
            case "leftDownCorner": el.y += amount; el.x -= amount; break;
            case "center":
                // Assuming symbol's relative origin is the center
                el.x = 0;
                el.y = 0;
                break;
        }

        // 4. Apply the Classic Tween to the frame range
        createClassicTweenRange(idx, start, end);
    }

    // Action: Move the eyeball left
    animateEyes("eyeBall", "left", moveAmount);

})();