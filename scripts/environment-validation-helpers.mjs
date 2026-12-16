export const ENVIRONMENT_VALIDATORS = {
  ForestConfig: {
    path: "src/compositions/forest-environment-v1/forest-config-validation.ts",
    exportName: "validateForestConfig",
    kind: "forest",
  },
  DesertConfig: {
    path: "src/compositions/desert-environment-v1/desert-config-validation.ts",
    exportName: "validateDesertConfig",
    kind: "desert",
  },
  VillageConfig: {
    path: "src/compositions/village-environment-v1/village-config-validation.ts",
    exportName: "validateVillageConfig",
    kind: "village",
  },
};

export function identifyEnvironmentValidator(configSource) {
  for (const [typeName, validator] of Object.entries(ENVIRONMENT_VALIDATORS)) {
    if (configSource.includes(typeName)) return validator;
  }
  return null;
}

export function compositionIdForDirectory(directory) {
  return directory.split("-").map((part) =>
    part.toLowerCase() === "v1" ? "V1" : part.charAt(0).toUpperCase() + part.slice(1)
  ).join("");
}

export function extractRemotionCompositionIds(rootSource) {
  const ids = new Set();
  for (const fragment of rootSource.split("<Composition").slice(1)) {
    const tag = fragment.split(">")[0];
    const marker = "id=";
    const start = tag.indexOf(marker);
    if (start < 0) continue;
    const quote = tag[start + marker.length];
    if (quote !== '"' && quote !== "'") continue;
    const valueStart = start + marker.length + 1;
    const valueEnd = tag.indexOf(quote, valueStart);
    if (valueEnd > valueStart) ids.add(tag.slice(valueStart, valueEnd));
  }
  return ids;
}

export function compositionRegistrationIssues({ directory, compositionId, sourceFiles, registeredIds }) {
  const exported = sourceFiles.some((source) =>
    source.includes(`export const ${compositionId}`) ||
    source.includes(`export function ${compositionId}`) ||
    source.includes(`export class ${compositionId}`)
  );
  if (!exported) {
    return [{
      file: `src/compositions/${directory}`,
      message: `expected exported component ${compositionId}; derive its name from the composition directory or update the naming convention`,
    }];
  }
  if (!registeredIds.has(compositionId)) {
    return [{
      file: "src/Root.tsx",
      message: `${directory}: missing Remotion registration <Composition id="${compositionId}" ... />`,
    }];
  }
  return [];
}

export function validateAssetManifest(manifest, catalogueIds, file) {
  const issues = [];
  if (!manifest || !Array.isArray(manifest.assets)) {
    return { assetIds: new Set(), issues: [{ file, message: "assets must be an array of catalogue asset IDs" }] };
  }
  const assetIds = new Set();
  manifest.assets.forEach((id, index) => {
    if (typeof id !== "string" || id.trim().length === 0) {
      issues.push({ file, message: `assets[${index}] must be a non-empty string asset ID` });
      return;
    }
    if (assetIds.has(id)) issues.push({ file, message: `assets contains duplicate ID "${id}"` });
    assetIds.add(id);
    if (!catalogueIds.has(id)) {
      issues.push({ file, message: `assets contains "${id}", which does not exist in src/shared/assets/catalogue.json` });
    }
  });
  return { assetIds, issues };
}
