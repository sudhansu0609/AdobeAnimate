// JSFL (JavaScript Flash) TypeScript Type Definitions
// Place this file in your Commands root directory to enable beautiful autocomplete,
// IntelliSense, and to clear linting warnings/errors in VS Code.

interface Flash {
    /** The URI path to the Configuration directory of Adobe Animate. */
    configURI: string;
    
    /** Returns the DOM (Document Object Model) of the currently active document. */
    getDocumentDOM(): DocumentDOM | null;
    
    /** Runs an external script file. */
    runScript(fileURI: string, functionName?: string, ...args: any[]): any;
    
    /** Prints messages to the Output panel. */
    trace(message: string): void;
    
    /** Runs an application menu command. */
    runMenuCommand(commandName: string): void;
}

interface DocumentDOM {
    /** Returns the Timeline object of the currently active scene or symbol edit. */
    getTimeline(): Timeline;
}

interface Timeline {
    /** Array of Layer objects in the timeline. */
    layers: Layer[];
    
    /** The index of the currently active frame (0-indexed). */
    currentFrame: number;
    
    /** Selects the specified layer. */
    setSelectedLayers(index: number, bReplaceCurrent?: boolean): void;
    
    /** Selects a range of frames. */
    setSelectedFrames(startFrame: number, endFrame: number, bReplaceCurrent?: boolean): void;
    
    /** Inserts a new keyframe at the specified frame index. */
    insertKeyframe(frameNum?: number): void;
    
    /** Creates a classic tween or motion tween on the current selection. */
    createMotionTween(): void;
}

interface Layer {
    /** The name of the layer. */
    name: string;
    
    /** Array of Frame objects in the layer. */
    frames: Frame[];
}

interface Frame {
    /** True if the frame is a keyframe. */
    isKeyframe: boolean;
    
    /** Array of elements (symbols, shapes, etc.) inside the frame. */
    elements: Element[];
}

interface Element {
    /** The name of the element instance. */
    name: string;
    
    /** The X position of the element. */
    x: number;
    
    /** The Y position of the element. */
    y: number;
    
    /** The transformation matrix of the element. */
    matrix: any;
    
    /** Gets the transformation point (pivot) of the symbol instance. */
    getTransformationPoint(): { x: number, y: number };
    
    /** The library item associated with this element (if a symbol). */
    libraryItem?: {
        timeline?: {
            frameCount: number;
        }
    };
    
    /** The first frame of a graphic symbol's animation cycle. */
    firstFrame?: number;
}

// Declare globals present in the JSFL environment
declare var fl: Flash;
declare var alert: (message: string) => void;
declare var prompt: (message: string, defaultVal?: string) => string | null;
declare var confirm: (message: string) => boolean;

// Common variables defined in commonVariables.jsfl
declare var CONFIG: any;
