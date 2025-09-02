function saveLayerParentingToFile() {
    var file = fl.configURI + "Commands/commonVariables.jsfl";
    fl.runScript(file);
    startFrame = 0;
    var doc = fl.getDocumentDOM();
    if (!doc) {
        alert("No document open!");
        return;
    }

    var layers = doc.getTimeline().layers;
    var lines = [];

    for (var i = 0; i < layers.length; i++) {
        if (layers[i].getRigParentAtFrame() !== null) {
           
            var parentLayer = layers[i].getRigParentAtFrame(startFrame);
            if (parentLayer !== null && parentLayer!=undefined) {
                var parentName = parentLayer.name; 
                lines.push(i + "," +layers[i].name+ "," + parentName);
            }
            else{
                lines.push(i + "," +layers[i].name+ ","+ "undefined");
            }
        }
    }

    // Path for temp parenting file (change if you want)
    var fileURI = fl.configURI + "LayerParenting.txt";

    // Save as CSV-like text
    FLfile.write(fileURI, lines.join("\n"));
    fl.trace("Parenting data saved to: " + fileURI);
}

saveLayerParentingToFile() 
// Change the frame's layer parent to be the temp layer
// tl.layers[layerIndex].setRigParentAtFrame(0, frameNumber);
function removeAllLayerParenting() {
    startFrame = 0;
    var doc = fl.getDocumentDOM();
    if (!doc) {
        alert("No document is open!");
        return;
    }

    var timeline = doc.getTimeline();
    var layers = timeline.layers;
    var count = 0;

    for (var i = 0; i < layers.length; i++) {
        // Only works in Animate CC where parentLayerIndex exists
        if (layers[i].getRigParentAtFrame(startFrame) !== null) {
            layers[i].setRigParentAtFrame(startFrame,-1)
            count++;
        }
    }

    fl.trace("Removed parenting from " + count + " layer(s).");
}
removeAllLayerParenting();