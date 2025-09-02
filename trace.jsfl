// JSFL: Trace Selected Image to Outline Only

var doc = fl.getDocumentDOM();
var file = fl.configURI + "Commands/commonVariables.jsfl";
fl.runScript(file);
if (!doc) {
    alert("Please open a document first.");
} else {
    var sel = doc.selection;
    if (!sel || sel.length === 0) {
        alert("Please select an image or bitmap on the stage.");
    } else {
        try {
            // Trace bitmap to outline
            var traceOptions = {
                traceMode: "OUTLINE",   // Only outlines
                simplifyTolerance: 1,   // Adjust if needed
                curveFit: "MEDIUM",     // Options: TIGHT, MEDIUM, LOOSE
                removeFills: true,
                removeStrokes: false
            };
            doc.traceBitmap(traceOptions);

            // Remove any remaining fills manually
            sel = doc.selection;
            for (var i = 0; i < sel.length; i++) {
                var elem = sel[i];
                if (elem.elementType === "shape") {
                    elem.fills = []; // Remove fills
                }
            }

            alert("Selected image traced to outline successfully!");

        } catch (e) {
            alert("Error tracing selected image:\n" + e);
        }
    }
}
