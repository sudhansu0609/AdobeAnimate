(function clearKeyframesFromCurrentToEnd() {
    var file = fl.configURI + "Commands/commonVariables.jsfl";
    fl.runScript(file);
    var doc = fl.getDocumentDOM();
    if (!doc) {
        alert("No document open!");
        return;
    }

    var timeline = doc.getTimeline();
    var layers = timeline.layers;
    var startFrame = timeline.currentFrame;   // playhead position
    var totalFrames = timeline.frameCount;    // total length of timeline

    // Loop through all layers and clear frames from current frame to end
    for (var i = 0; i < layers.length; i++) {
        timeline.setSelectedLayers(i);
        timeline.setSelectedFrames(startFrame, totalFrames - 1);
        timeline.clearKeyframes();
    }

    // fl.trace("✅ Keyframes cleared from frame " + startFrame + " to end (" + (totalFrames - 1) + ")");
})();
