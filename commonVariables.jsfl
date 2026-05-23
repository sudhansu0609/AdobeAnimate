// common.jsfl

//✅ Global variables
var moveFrames = 6;
var CONFIG = {
    moveFrames: moveFrames,
    moveAmount: 5,
    moveAmountlESS: 3,
    alertOnMissingLayer: true,
    browFrames: 10,
    browMoveAmount: 5,
    browMoveAmountLess: 5,
    browDelayFrames: 12,
    limbMoveFrames : 10,
    handMoveFrames: moveFrames,
    handMoveAmount: 20,
    handSwayDegrees: 5,
    bodyMoveFrames: moveFrames,
    wristMoveFrames: moveFrames,
    palmMoveFrames: moveFrames,
    wristSwayDegrees: 90,
    palmSwayDegrees: 90,
    bodySwayDegrees: 5,
    blinkStartOffset: 20,// relative to start frame
    blinkFrames: 5

};

// ✅ Utility functions (if you want them global too)
function getDoc() {
    var doc = fl.getDocumentDOM();
    if (!doc) {
        alert("No document open!");
        return null;
    }
    return doc;
}
