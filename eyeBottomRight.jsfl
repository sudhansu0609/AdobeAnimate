(function main() {
    var file = fl.configURI + "Commands/commonVariables.jsfl";
    fl.runScript(file);
    var doc = fl.getDocumentDOM();
    if (!doc) {
        alert("No document open!");
        return;
    }

    var timeline = doc.getTimeline();
    var layers = timeline.layers;
    var startFrame = timeline.currentFrame;
    var moveFrames = CONFIG.moveFrames; // number of frames for movement tween
    var moveAmount = CONFIG.moveAmount; // default pixels to move
    // var moveFrames = 6; // number of frames for movement tween
    // var moveAmount = 8; // default pixels to move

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

    // ✅ Move both eyes together
    function animateEyes(layerName, direction, amount) {
        var idx = findLayerIndex(layerName);
        if (idx < 0) {
            alert("Layer not found: " + layerName);
            return;
        }

        var start = startFrame;
        var end = startFrame + moveFrames;

        ensureKeyframe(idx, start);
        ensureKeyframe(idx, end);

        var el = getElement(idx, end);
        if (!el) return;

        switch (direction) {
            case "left":  el.x -= amount; break;
            case "right": el.x += amount; break;
            case "up":    el.y -= amount; break;
            case "down":  el.y += amount; break;
            case "rightUpCorner": 
                 el.y -= amount;
                 el.x += amount;
                break;
            case "rightDownCorner":
                  el.y += amount;
                  el.x += amount;
                break;
            case "leftUpCorner":
                  el.y -= amount;
                  el.x -= amount;
                break;
            case "leftDownCorner":
                  el.y += amount;
                  el.x -= amount;
                break;
        }

        //createClassicTweenRange(idx, start, end);
    }

    // 👇 Examples:
    animateEyes("eyeBall", "rightDownCorner", moveAmount);

})();
