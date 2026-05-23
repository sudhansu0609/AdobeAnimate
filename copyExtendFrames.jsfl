// Khayal3baje Tech - Frame Duplicator v5.0 (Keyframe Preserving)
var dom = fl.getDocumentDOM();

if (dom) {
    var timeline = dom.getTimeline();
    var sel = timeline.getSelectedFrames();

    if (sel && sel.length >= 3) {
        var lIdx = sel[0]; 
        var start = sel[1];
        var end = sel[2];
        var span = end - start;
        var initialLastFrame = timeline.layers[lIdx].frameCount;

        var repeatInput = prompt("Original Layer Length: " + initialLastFrame + "\nHow many loops?", "1");
        var repeatCount = parseInt(repeatInput);

        if (!isNaN(repeatCount) && repeatCount > 0) {
            // 1. Copy original source
            timeline.setSelectedFrames([lIdx, start, end]);
            timeline.copyFrames();

            // 2. Loop and Insert
            for (var i = 0; i < repeatCount; i++) {
                var insertAt = end + (i * span);
                
                // Select specific layer and frame, insert frames ONLY here
                timeline.setSelectedFrames([lIdx, insertAt, insertAt], true);
                timeline.insertFrames(span, false); 
                
                // Paste the loop
                timeline.pasteFrames();

                var loopInternalStart = insertAt + 1;
                var loopInternalEnd = insertAt + span;
                timeline.setSelectedFrames([lIdx, loopInternalStart, loopInternalEnd], true);
                timeline.clearKeyframes();
            }

            // 3. Final Trim to keep your 4442 limit
            var finalCount = timeline.layers[lIdx].frameCount;
            if (finalCount > initialLastFrame) {
                timeline.setSelectedFrames([lIdx, initialLastFrame, finalCount], true);
                timeline.removeFrames();
            }

            fl.trace("Success: Looped and prevented keyframe clutter on Layer " + (lIdx + 1));
        }
    } else {
        alert("Select frames 1 to 94 on your layer first!");
    }
}