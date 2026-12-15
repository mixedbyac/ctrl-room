// Private versions ("listen first"): a version you upload starts private — only engineers can see or play it —
// until you tap Make live. Kept on the project: settings.private = { [versionId]: { body, text } }
// (body/text = the "ready to listen" update and text that go out when it goes live).

/** The private-version map of a project. */
export const privateMap = (project) => (project?.settings && typeof project.settings.private === 'object' && project.settings.private) || {};
export const isPrivate = (project, v) => !!(v && privateMap(project)[v.id]);
/** What a viewer may see: engineers see everything; everyone else doesn't see private versions. */
export const showFor = (vs = [], project, eng) => (eng ? vs : vs.filter((v) => !privateMap(project)[v.id]));

// who is using the app (set by AppShell), so uploads know whether to start private
let viewerEng = false;
export const setViewerEng = (e) => { viewerEng = !!e; };
export const viewerIsEng = () => viewerEng;
