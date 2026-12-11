import {readFile, writeFile} from "node:fs/promises";
import {createSceneRecipeFromPlan} from "../src/shared/scene-recipe/plan.ts";

const [inputPath, outputPath] = process.argv.slice(2);
if (!inputPath || !outputPath) {
  console.error("Usage: npm run recipe:assemble -- <prompt-plan.json> <recipe-props.json>");
  process.exit(1);
}
try {
  const input = JSON.parse(await readFile(inputPath, "utf8"));
  const result = createSceneRecipeFromPlan(input?.prompt, input?.plan);
  if (!result.success) {
    console.error("Scene recipe plan is invalid:");
    for (const issue of result.issues) console.error(`- ${issue.path || "<root>"}: ${issue.message}`);
    process.exit(1);
  }
  await writeFile(outputPath, `${JSON.stringify({recipe: result.recipe}, null, 2)}\n`, "utf8");
  console.log(`Validated recipe written to ${outputPath}`);
} catch (error) {
  console.error(`Could not assemble scene recipe: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
