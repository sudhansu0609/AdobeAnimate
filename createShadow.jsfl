var dom = fl.getDocumentDOM();
if (dom) {
    var timeline = dom.getTimeline();
    
    // 1. Mandatory: Enable Advanced Layers to allow filters/alpha on Graphics
    dom.advancedLayersEnabled = true;

    // 2. CREATE MASTER LAYER & PARENTING
    timeline.setSelectedLayers(0, true);
    timeline.addNewLayer("Master_Control", "normal", true);
    var layers = timeline.layers;

    
    // Hierarchy: Master(0) -> Char(1) -> Shadow(2)
    layers[1].setRigParentAtFrame (layers[0], 0);
    layers[2].setRigParentAtFrame (layers[1], 0);

    var shadowLayer = layers[2];

    // 3. APPLY EFFECTS ACROSS TIMELINE

    var frame = shadowLayer.frames[0];

    var element = frame.elements[0];
    dom.selection = [element];
    // Applies 100% Black Tint to the Graphic Symbol
    dom.setInstanceTint(0x000000, 100);


   filterform = shadowLayer.getFiltersAtFrame(0);
   fl.trace("Success: Looped and prevented keyframe clutter on Layer " + (filterform));
   for (var prop in filterform) {
    fl.trace(prop + ": " + filterform[prop]);
   }

   shadowLayer.setFiltersAtFrame(0, [{
                name: "blurFilter", 
                blurX: 4, 
                blurY: 4, 
                quality: "low"
            }]);
   myCxform = shadowLayer.getColorTransformAtFrame (0);
   fl.trace("Success: Looped and prevented keyframe clutter on Layer " + (myCxform));
   for (var prop in myCxform) {
    fl.trace(prop + ": " + myCxform[prop]);
   }

    shadowLayer.setColorTransformAtFrame(0, {
        colorAlphaAmount: 0,
        colorAlphaPercent: 40,
        colorRedAmount: 0,
        colorRedPercent: 100,
        colorGreenAmount: 0,
        colorGreenPercent: 100,
        colorBlueAmount: 0,
        colorBluePercent: 100,

    });

    fl.trace("Success: Graphic-compatible Shadow Rig completed.");

}