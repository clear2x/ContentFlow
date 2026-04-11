import { config } from "@remotion/eslint-config-flat";

const noCssAnimationsRule = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Forbid CSS animations in Remotion components (causes flickering during render)",
    },
    messages: {
      cssAnimation:
        "CSS 'animation' property is forbidden in Remotion — use useCurrentFrame() + spring()/interpolate() instead",
      cssKeyframes:
        "@keyframes is forbidden in Remotion — use useCurrentFrame() + spring()/interpolate() instead",
      tailwindAnimate:
        "Tailwind 'animate-*' class is forbidden in Remotion — use useCurrentFrame() + spring()/interpolate() instead",
    },
  },
  create(context) {
    return {
      Property(node) {
        if (
          node.key &&
          node.key.type === "Identifier" &&
          (node.key.name === "animation" || node.key.name === "animationName")
        ) {
          context.report({
            node,
            messageId: "cssAnimation",
          });
        }
      },
      Literal(node) {
        if (typeof node.value === "string" && node.value.includes("@keyframes")) {
          context.report({
            node,
            messageId: "cssKeyframes",
          });
        }
      },
      TemplateLiteral(node) {
        const fullText = node.quasis.map((q) => q.value.raw).join("");
        if (fullText.includes("@keyframes")) {
          context.report({
            node,
            messageId: "cssKeyframes",
          });
        }
      },
    };
  },
};

export default [
  ...config,
  {
    files: ["src/**/*.{tsx,ts,jsx,js}"],
    plugins: {
      "remotion-rules": {
        rules: {
          "no-css-animations": noCssAnimationsRule,
        },
      },
    },
    rules: {
      "remotion-rules/no-css-animations": "error",
      "no-restricted-syntax": [
        "error",
        {
          selector: 'Literal[value=/animate-/]',
          message:
            "Tailwind 'animate-*' class is forbidden in Remotion — use useCurrentFrame() + spring()/interpolate() instead",
        },
      ],
    },
  },
];
