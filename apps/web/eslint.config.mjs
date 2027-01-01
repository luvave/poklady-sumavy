import { baseConfig, webWrapperBoundaryConfig } from "@poklady/config/eslint";

export default [{ ignores: ["public/**"] }, ...baseConfig, webWrapperBoundaryConfig];
