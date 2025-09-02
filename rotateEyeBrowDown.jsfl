(function main() {
    var file = fl.configURI + "Commands/commonVariables.jsfl";
    fl.runScript(file);
    var doc = fl.getDocumentDOM();
    if (!doc) {
        alert("No document is open!");
        return;
    }

    var timeline = doc.getTimeline();
    var layers = timeline.layers;
    var startFrame = timeline.currentFrame; // <<-- NEW: start at playhead
    var moveFrames = 10;

    var browFrames = CONFIG.browFrames;
    var browMoveAmount = -CONFIG.browMoveAmount;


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


    function animateEyeBrowsDown(browLayerName) {
        var idx = findLayerIndex(browLayerName);
        if (idx < 0) return;

        var browStart = startFrame + browFrames;

        ensureKeyframe(idx, browStart);
        ensureKeyframe(idx, browStart + browFrames);

        var brow = getElement(idx, browStart);
        brow.rotation += browMoveAmount;

        //createClassicTweenRange(idx, browStart, blinkStart + blinkFrames);
    }

    function animateLeftEyeBrowsDown(browLayerName) {
        var idx = findLayerIndex(browLayerName);
        if (idx < 0) return;

        var browStart = startFrame + browFrames;

        ensureKeyframe(idx, browStart);
        ensureKeyframe(idx, browStart + browFrames);

        var brow = getElement(idx, browStart);
        brow.rotation -= browMoveAmount;

        //createClassicTweenRange(idx, browStart, blinkStart + blinkFrames);
    }

    animateLeftEyeBrowsDown("leftEyeBrow");
    animateEyeBrowsDown("rightEyeBrow");

})();
