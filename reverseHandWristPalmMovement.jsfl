
(function () {
    // ----------------- CONFIG -----------------
    // Set visual direction for all characters:
    // "ccw" = make positive degrees visually counterclockwise for all instances
    // "cw"  = make positive degrees visually clockwise for all instances
    var FORCE_DIRECTION = "ccw"; // change to "cw" if you want clockwise

    // safe-run: try to load optional config script
    var file = fl.configURI + "Commands/commonVariables.jsfl";
    try {
        fl.runScript(file);
    } catch (e) {
        // ignore if not present
    }

    var doc = fl.getDocumentDOM();
    if (!doc) {
        alert("No document is open!");
        return;
    }

    var timeline = doc.getTimeline();
    var layers = timeline.layers;
    var startFrame = timeline.currentFrame;

    // fallback CONFIGs if CONFIG is not defined
    var handMoveFrames = (typeof CONFIG !== "undefined" && CONFIG.limbMoveFrames) ? CONFIG.limbMoveFrames : 8;
    var wristMoveFrames = handMoveFrames;
    var palmMoveFrames = handMoveFrames;
    var bodyMoveFrames = handMoveFrames;

    var HAND_DEG = (typeof CONFIG !== "undefined" && CONFIG.handSwayDegrees) ? CONFIG.handSwayDegrees : 12;
    var WRIST_DEG = (typeof CONFIG !== "undefined" && CONFIG.wristSwayDegrees) ? CONFIG.wristSwayDegrees : 10;
    var PALM_DEG = (typeof CONFIG !== "undefined" && CONFIG.palmSwayDegrees) ? CONFIG.palmSwayDegrees : 8;
    var BODY_DEG = (typeof CONFIG !== "undefined" && CONFIG.bodySwayDegrees) ? CONFIG.bodySwayDegrees : 4;

    var delayFrames = 25;

    // ----------------- helpers -----------------
    function findLayerIndex(name) {
        for (var i = 0; i < layers.length; i++) {
            if (layers[i].name && layers[i].name.toLowerCase() === name.toLowerCase()) {
                return i;
            }
        }
        return -1;
    }

    function ensureKeyframe(layerIndex, frameIndex) {
        timeline.setSelectedLayers(layerIndex);
        timeline.setSelectedFrames(frameIndex, frameIndex);
        var fr = layers[layerIndex].frames[frameIndex];
        if (!fr || !fr.isKeyframe) {
            timeline.insertKeyframe(frameIndex);
        }
    }

    function getElement(layerIndex, frameIndex) {
        var fr = layers[layerIndex].frames[frameIndex];
        if (fr && fr.elements && fr.elements.length > 0) {
            return fr.elements[0];
        }
        return null;
    }

    function createClassicTweenRange(layerIndex, start, end) {
        timeline.setSelectedLayers(layerIndex);
        timeline.setSelectedFrames(start, end);
        timeline.createMotionTween();
    }

    // Compute desired sign from FORCE_DIRECTION constant
    function desiredSignFromForce() {
        return (FORCE_DIRECTION && FORCE_DIRECTION.toLowerCase() === "cw") ? -1 : 1;
    }

    // check if matrix is mirrored using determinant
    function isMirrored(m) {
        return (m.a * m.d - m.b * m.c) < 0;
    }

    // rotate matrix around transformation pivot; compensate for mirrored instances
    // and honor FORCE_DIRECTION so visual rotation direction is consistent across characters
    function rotateMatrixAroundPivotConsistent(el, degrees) {
        if (!el) {
            return false;
        }
        try {
            var pivot = el.getTransformationPoint();
            if (!pivot) {
                pivot = { x: 0, y: 0 };
            }

            var m = el.matrix;
            var det = m.a * m.d - m.b * m.c;
            var mirrored = det < 0;

            // determine visual sign we want:
            // desiredSign: +1 means positive degrees should visually be CCW (FORCE_DIRECTION="ccw")
            // mirrorComp: if mirrored, flip so visual direction remains same
            var desiredSign = desiredSignFromForce(); // +1 for ccw, -1 for cw
            var mirrorComp = mirrored ? -1 : 1;
            var effective = desiredSign * mirrorComp * degrees;

            var px = pivot.x * m.a + pivot.y * m.c + m.tx;
            var py = pivot.x * m.b + pivot.y * m.d + m.ty;

            var rad = effective * Math.PI / 180;
            var cos = Math.cos(rad);
            var sin = Math.sin(rad);

            var a = m.a, b = m.b, c = m.c, d = m.d, tx = m.tx, ty = m.ty;
            tx -= px;
            ty -= py;

            var newA = a * cos - b * sin;
            var newB = a * sin + b * cos;
            var newC = c * cos - d * sin;
            var newD = c * sin + d * cos;

            m.a = newA;
            m.b = newB;
            m.c = newC;
            m.d = newD;
            m.tx = tx * cos - ty * sin + px;
            m.ty = tx * sin + ty * cos + py;

            el.matrix = m;
            ////fl.trace("    rotated (mirrored=" + mirrored + ") by " + effective + " (requested " + degrees + ", force=" + FORCE_DIRECTION + ")");
            return true;
        } catch (err) {
            ////fl.trace("    rotate failed: " + err);
            return false;
        }
    }

    function logElementInfo(layerName, frameIndex) {
        var idx = findLayerIndex(layerName);
        ////fl.trace("Layer '" + layerName + "' idx=" + idx + " frame=" + frameIndex);
        if (idx < 0) {
            ////fl.trace("  layer not found");
            return;
        }
        var fr = layers[idx].frames[frameIndex];
        if (!fr) {
            ////fl.trace("  no frame object");
            return;
        }
        ////fl.trace("  isKeyframe=" + !!fr.isKeyframe + " elements=" + (fr.elements ? fr.elements.length : 0));
        var el = getElement(idx, frameIndex);
        if (!el) {
            ////fl.trace("  element: <none>");
            return;
        }
        try {
            var m = el.matrix;
            var det = m.a * m.d - m.b * m.c;
            var ang = Math.atan2(m.b, m.a) * 180 / Math.PI;
            ////fl.trace("  matrix a=" + m.a.toFixed(4) + " b=" + m.b.toFixed(4) + " c=" + m.c.toFixed(4) + " d=" + m.d.toFixed(4) + " tx=" + m.tx.toFixed(2) + " ty=" + m.ty.toFixed(2));
            ////fl.trace("   determinant=" + det.toFixed(6) + " angle=" + ang.toFixed(2));
            var pivot = el.getTransformationPoint();
            if (pivot) {
                ////fl.trace("   pivot x=" + pivot.x + " y=" + pivot.y);
            }
        } catch (e) {
            ////fl.trace("  couldn't read matrix: " + e);
        }
    }

    // symmetric animation: set start to current and end rotated by -degrees (you used this pattern)
    function animateLimbSymmetric(layerName, frames, degrees, offset) {
        var idx = findLayerIndex(layerName);
        if (idx < 0) {
            ////fl.trace("animateLimbSymmetric: layer not found: " + layerName);
            return;
        }
        var sFrame = startFrame + (offset || 0);
        var eFrame = sFrame + frames;

        ////fl.trace("=== animate '" + layerName + "' start=" + sFrame + " end=" + eFrame + " deg=" + degrees + " ===");

        ensureKeyframe(idx, sFrame);
        ensureKeyframe(idx, eFrame);

        ////fl.trace(" BEFORE:");
        logElementInfo(layerName, sFrame);
        logElementInfo(layerName, eFrame);

        var elStart = getElement(idx, sFrame);
        var elEnd = getElement(idx, eFrame);
        if (!elStart || !elEnd) {
            ////fl.trace("  missing element at start or end. Aborting.");
            return;
        }

        // Note: your working code rotates only the END frame (keeps start as base)
        // We keep that behavior but ensure FORCE_DIRECTION consistency for mirrored instances
        rotateMatrixAroundPivotConsistent(elEnd, -degrees);

        // ////fl.trace(" AFTER:");
        // logElementInfo(layerName, sFrame);
        // logElementInfo(layerName, eFrame);

        createClassicTweenRange(idx, sFrame, eFrame);
        //////fl.trace(" tween created for " + layerName);
    }

    // ----------------- RUN -----------------
    animateLimbSymmetric("rightArm", handMoveFrames, -HAND_DEG, 0);
    animateLimbSymmetric("rightWrist", wristMoveFrames, -WRIST_DEG, 0);
    animateLimbSymmetric("rightPalm", palmMoveFrames, -PALM_DEG, 0);
    animateLimbSymmetric("body", bodyMoveFrames, -BODY_DEG, 0);

    animateLimbSymmetric("rightArm", handMoveFrames, HAND_DEG, delayFrames);
    animateLimbSymmetric("rightWrist", wristMoveFrames, WRIST_DEG, delayFrames);
    animateLimbSymmetric("rightPalm", palmMoveFrames, PALM_DEG, delayFrames);
    animateLimbSymmetric("body", bodyMoveFrames, BODY_DEG, delayFrames);

    //alert("Done. Check Output panel for ////fl.trace logs.");
})();
