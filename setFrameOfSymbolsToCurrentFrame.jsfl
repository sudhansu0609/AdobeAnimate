(function main() {
    var doc = fl.getDocumentDOM();
    if (!doc) {
        alert("No document open!");
        return;
    }

    var timeline = doc.getTimeline();
    var layers = timeline.layers;
    var currentFrame = timeline.currentFrame;

    // Loop through all layers at the current frame
    for (var i = 0; i < layers.length; i++) {
        var frame = layers[i].frames[currentFrame];
        if (!frame || !frame.elements) continue;

        for (var j = 0; j < frame.elements.length; j++) {
            var el = frame.elements[j];
            if (!el.libraryItem) continue; // not a symbol

            // Only handle graphic/movieclip/button symbols
            if (el.libraryItem.itemType === "movie clip" ||
                el.libraryItem.itemType === "graphic" ||
                el.libraryItem.itemType === "button") {

                var symTimeline = el.libraryItem.timeline;
                var maxFrames = symTimeline.frameCount;

                if (currentFrame < maxFrames) {
                    // ✅ Set symbol to same frame as stage
                    el.firstFrame = currentFrame;
                }
            }
        }
    }

    //fl.trace("✅ All symbols on frame " + (currentFrame + 1) + " set to their matching frame (where available).");
})();
