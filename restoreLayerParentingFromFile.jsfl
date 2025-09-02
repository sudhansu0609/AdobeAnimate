function restoreLayerParentingFromFile() {
    var file = fl.configURI + "Commands/commonVariables.jsfl";
    fl.runScript(file);
    var startFrame = 0;
    var doc = an.getDocumentDOM();
    if (!doc) {
        alert("No document open!");
        return;
    }

    var fileURI = fl.configURI + "LayerParenting.txt";
    if (!FLfile.exists(fileURI)) {
        alert("No parenting file found!");
        return;
    }

    var text = FLfile.read(fileURI);
    var lines = text.split("\n");
    var layers = doc.getTimeline().layers;
    fl.trace(lines.length);
    for (var lineNum = 0; lineNum < lines.length; lineNum++) {
        var parts = lines[lineNum].split(",");

            
        var childIndex = parseInt(parts[0], 10);
        var layername = parts[1];
        var parentLayerName = parts[2];
        for (var i = 0; i < layers.length; i++) {
            if (layers[i].name == parentLayerName) {
                var parentLayerObj =  layers[i];
                layers[childIndex].setRigParentAtFrame(parentLayerObj, startFrame);
            }
        }

    }

    fl.trace("Parenting restored from file and file deleted.");
}
function getLayerByName(index, name) {
    var doc = an.getDocumentDOM();
    if (!doc) return null;

    var layers = doc.getTimeline().layers;
        if (layers[i].name === name) {
            return layers[i]; 
        }
    return null; // not found
}

restoreLayerParentingFromFile();