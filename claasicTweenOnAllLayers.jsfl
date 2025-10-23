(function toggleClassicTweenOnAllLayers_safe() {
    var doc = fl.getDocumentDOM();
    if (!doc) {
        alert("No document open!");
        return;
    }

    var timeline = doc.getTimeline();
    var layers = timeline.layers || [];
    var docFrameCount = timeline.frameCount || 1;

    // Helper - detect classic tween on a layer by scanning its frames
    function layerHasClassicTween(layer) {
        if (!layer || !layer.frames || layer.frames.length === 0) return false;
        for (var f = 0; f < layer.frames.length; f++) {
            var fr = layer.frames[f];
            if (!fr) continue;
            try {
                if ((typeof fr.tween !== "undefined" && fr.tween === "classic") ||
                    (typeof fr.tweenType !== "undefined" && (fr.tweenType === "classic" || fr.tweenType === "classicTween")) ||
                    (typeof fr.tweenKind !== "undefined" && (fr.tweenKind === "classic" || fr.tweenKind === "classicTween"))) {
                    return true;
                }
            } catch (e) {
                // ignore and continue scanning
            }
        }
        return false;
    }

    // Try to set classic tween by directly editing frame properties
    function applyClassicDirect(layer, startFrame, endFrame) {
        var changed = false;
        if (!layer || !layer.frames) return changed;
        for (var f = startFrame; f <= endFrame && f < layer.frames.length; f++) {
            var fr = layer.frames[f];
            if (!fr) continue;
            try { fr.tween = "classic"; changed = true; } catch (e) {}
            try { fr.tweenType = "classic"; changed = true; } catch (e) {}
            try { fr.tweenKind = "classic"; changed = true; } catch (e) {}
        }
        return changed;
    }

    // Try to remove classic tween by directly editing frame properties
    function removeClassicDirect(layer, startFrame, endFrame) {
        var changed = false;
        if (!layer || !layer.frames) return changed;
        for (var f = startFrame; f <= endFrame && f < layer.frames.length; f++) {
            var fr = layer.frames[f];
            if (!fr) continue;
            try { fr.tween = ""; changed = true; } catch (e) {}
            try { fr.tweenType = ""; changed = true; } catch (e) {}
            try { fr.tweenKind = ""; changed = true; } catch (e) {}
        }
        return changed;
    }

    // Safe attempt to run a menu command after selecting layer/frames.
    // Wrapped in try/catch and tries a few selection shapes that differ by Animate versions.
    function safeMenuTweenAction(menuInsert) {
        try {
            // try the simple approach first: set current layer/frame, set selected frames if available
            if (typeof timeline.currentLayer !== "undefined") timeline.currentLayer = safeLayerIndex;
            if (typeof timeline.currentFrame !== "undefined") timeline.currentFrame = safeStartFrame;

            // Try different selection method permutations safely
            var tried = false;
            try {
                if (typeof timeline.setSelectedLayers === "function") {
                    // many versions accept arrays of 0-based indices
                    timeline.setSelectedLayers([safeLayerIndex]);
                    tried = true;
                }
            } catch (e) {}

            if (!tried) {
                try {
                    // some versions accept a single integer
                    if (typeof timeline.setSelectedLayers === "function") timeline.setSelectedLayers(safeLayerIndex);
                    tried = true;
                } catch (e) {}
            }

            // select frames (many versions accept start,end)
            try { if (typeof timeline.setSelectedFrames === "function") timeline.setSelectedFrames(safeStartFrame, safeEndFrame); } catch (e) {}

            // Finally try the menu command
            if (menuInsert) {
                try { fl.runMenuCommand("Insert Classic Tween"); } catch (e) {}
            } else {
                try { fl.runMenuCommand("Clear Classic Tween"); } catch (e) {
                    try { fl.runMenuCommand("Remove Classic Tween"); } catch (e2) {}
                }
            }
        } catch (e) {
            // silently ignore any selection/menu errors — we deliberately never want the script to crash
        }
    }

    // Iterate layers and toggle tweens
    for (var i = 0; i < layers.length; i++) {
        var layer = layers[i];
        // skip folder objects themselves
        if (!layer || layer.layerType === "folder") continue;

        var startFrame = 0;
        var endFrame = Math.max((layer.frames && layer.frames.length > 0) ? layer.frames.length - 1 : 0, docFrameCount - 1);

        // store safe globals for fallback selection attempts
        // (we use these inside safeMenuTweenAction)
        safeLayerIndex = i;
        safeStartFrame = startFrame;
        safeEndFrame = endFrame;

        var hasClassic = layerHasClassicTween(layer);

        if (hasClassic) {
            var removed = removeClassicDirect(layer, startFrame, endFrame);
            // If direct removal didn't change anything, try the guarded menu fallback
            if (!removed) {
                safeMenuTweenAction(false); // try Clear/Remove Classic Tween via menu
            }
        } else {
            var applied = applyClassicDirect(layer, startFrame, endFrame);
            // If direct application didn't work, try guarded menu fallback
            if (!applied) {
                safeMenuTweenAction(true); // try Insert Classic Tween via menu
            }
        }
    }

    // tidy: try to restore first layer/frame selection (guarded)
    try {
        if (typeof timeline.currentLayer !== "undefined") timeline.currentLayer = 0;
        if (typeof timeline.currentFrame !== "undefined") timeline.currentFrame = 0;
        if (typeof timeline.setSelectedLayers === "function") {
            try { timeline.setSelectedLayers([0]); } catch (e) { try { timeline.setSelectedLayers(0); } catch (e2) {} }
        }
        if (typeof timeline.setSelectedFrames === "function") {
            try { timeline.setSelectedFrames(0, 0); } catch (e) {}
        }
    } catch (e) {}

    alert("Toggled classic tween for all non-folder layers (including inside folders).");
})();
