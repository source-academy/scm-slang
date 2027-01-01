import * as runner from "@sourceacademy/conductor/runner";
import SchemeEvaluator from "./SchemeEvaluator.js";
import { FULL_CHAPTER } from "../stdlib/chapters.js";

const { initialise } = runner as any;
// Set by the build, one bundle per chapter; absent in the Full Scheme bundle
declare const SCHEME_CHAPTER: number | undefined;
const chapter =
  typeof SCHEME_CHAPTER === "number" ? SCHEME_CHAPTER : FULL_CHAPTER;
// Set by the build of the concurrent bundle
declare const SCHEME_CONCURRENT: boolean | undefined;
const concurrent = typeof SCHEME_CONCURRENT === "boolean" && SCHEME_CONCURRENT;

class ChapterEvaluator extends SchemeEvaluator {
  constructor(conductor: any) {
    super(conductor, chapter, concurrent);
  }
}

const { runnerPlugin, conduit } = initialise(ChapterEvaluator);

declare const self: any;
self.scmSlangRunnerPlugin = runnerPlugin;
self.scmSlangConduit = conduit;
