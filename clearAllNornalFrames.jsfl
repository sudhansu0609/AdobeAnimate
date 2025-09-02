(function removeFramesFromCurrentToEnd() {
    var file = fl.configURI + "Commands/commonVariables.jsfl";
    fl.runScript(file);
    var doc = fl.getDocumentDOM();
    if (!doc) { alert("No document open."); return; }

    var tl = doc.getTimeline();
    var start = tl.currentFrame;          // current playhead
    var end   = tl.frameCount - 1;        // last frame index

    if (start > end) { alert("Nothing to remove."); return; }

    var layers = tl.layers;
    var state = [];

    // Save and unlock/restore later
    for (var i = 0; i < layers.length; i++) {
        state[i] = {
            locked:   layers[i].locked,
            visible:  layers[i].visible,
            outline:  layers[i].outline
        };
        // if (layers[i].layerType !== "folder") {
        //     layers[i].locked  = false;
        //     layers[i].visible = true;
        //     layers[i].outline = false;
        // }
    }

    // Loop layers and actually delete frames (Shift+F5 equivalent)
    for (var j = 0; j < layers.length; j++) {
        if (layers[j].layerType === "folder") continue;

        tl.setSelectedLayers(j, true);
        tl.removeFrames(start, end);   // << this removes timeline frames
    }

    // Restore layer states
    for (var k = 0; k < layers.length; k++) {
        layers[k].locked  = state[k].locked;
        layers[k].visible = state[k].visible;
        layers[k].outline = state[k].outline;
    }

    tl.currentFrame = Math.min(start, tl.frameCount - 1);

    // fl.trace("Removed frames " + start + " to " + end + " (inclusive).");
})();
