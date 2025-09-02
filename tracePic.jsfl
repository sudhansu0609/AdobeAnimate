// JSFL Script: Raster-to-Vector Conversion
// This will import a bitmap, place it on stage, trace it into vectors

(function () {
    var file = fl.configURI + "Commands/commonVariables.jsfl";
    fl.runScript(file);
    var doc = fl.getDocumentDOM();
    if (!doc) {
        alert("No document open.");
        return;
    }

    // Ask user to choose an image
    var imgFile = fl.browseForFileURL("open", "Choose an image (PNG/JPG)");
    if (!imgFile) {
        return;
    }

    // Import the bitmap
    doc.importFile(imgFile, true); // true = center on stage
    var sel = doc.selection;
    if (!sel || sel.length === 0) {
        alert("Could not import or select the image.");
        return;
    }

    // Convert to shape
    doc.traceBitmap(1, 200, "normal", "pixels", "normal"); 
    // params: (threshold, minimumArea, curveFit, cornerThreshold, smoothness)

    // Optional: put into its own symbol
    doc.convertToSymbol("graphic", "tracedImage", "center");
    alert("Image traced and converted to vector symbol!");
})();
