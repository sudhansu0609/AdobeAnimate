(function () {
    var doc = fl.getDocumentDOM();
    if (doc) {
        var start = new Date().getTime();
        try {
            if (doc.path) {
                doc.save();
                var end = new Date().getTime();
                var duration = (end - start) / 1000;
                fl.trace("  [Fast Save] Completed in " + duration.toFixed(3) + " seconds.");
            } else {
                // Not saved yet, trigger Save As dialog
                fl.saveDocumentAs(doc);
            }
        } catch (e) {
            fl.trace("  [Fast Save Error] " + e);
        }
    }
})();
