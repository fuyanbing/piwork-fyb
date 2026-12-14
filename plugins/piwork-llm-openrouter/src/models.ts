import type { ProviderChatModelDefinition } from "@piwork/model-provider-sdk";

/**
 * Model catalog migrated from the Dify plugin at llm/langgenius-openrouter_0.3.0
 * (models/llm/*.yaml, ordered by _position.yaml). Prices are converted from
 * the Dify pricing unit to per-million-token values; verify list prices
 * against the provider's official site.
 */
export const modelCatalog: ProviderChatModelDefinition[] = [
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "Auto Router",
    },
    modelId: "openrouter/auto",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        name: "top_k",
        type: "string",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 1024,
        max: 4096,
        name: "max_tokens",
        type: "int",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0,
      output: 0,
    },
    properties: {
      contextSize: 2_000_000,
      defaultMaxTokens: 1024,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gpt-6.1-sol-pro",
    },
    modelId: "openai/gpt-6.1-sol-pro",
    modelType: "llm",
    parameterRules: [
      {
        default: 4096,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "xhigh", "high", "medium", "low", "none"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 2,
      output: 10,
    },
    properties: {
      contextSize: 1_050_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gpt-6.1-sol",
    },
    modelId: "openai/gpt-6.1-sol",
    modelType: "llm",
    parameterRules: [
      {
        default: 4096,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "xhigh", "high", "medium", "low", "none"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 2,
      output: 10,
    },
    properties: {
      contextSize: 1_050_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gpt-6-astra-pro",
    },
    modelId: "openai/gpt-6-astra-pro",
    modelType: "llm",
    parameterRules: [
      {
        default: 4096,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "xhigh", "high", "medium", "low", "none"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 10,
      output: 50,
    },
    properties: {
      contextSize: 1_050_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gpt-6-astra",
    },
    modelId: "openai/gpt-6-astra",
    modelType: "llm",
    parameterRules: [
      {
        default: 4096,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "xhigh", "high", "medium", "low", "none"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 10,
      output: 50,
    },
    properties: {
      contextSize: 1_050_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gpt-6-sol-pro",
    },
    modelId: "openai/gpt-6-sol-pro",
    modelType: "llm",
    parameterRules: [
      {
        default: 4096,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "xhigh", "high", "medium", "low", "none"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 2,
      output: 10,
    },
    properties: {
      contextSize: 1_050_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gpt-6-sol",
    },
    modelId: "openai/gpt-6-sol",
    modelType: "llm",
    parameterRules: [
      {
        default: 4096,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "xhigh", "high", "medium", "low", "none"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 2,
      output: 10,
    },
    properties: {
      contextSize: 1_050_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gpt-6-luna-pro",
    },
    modelId: "openai/gpt-6-luna-pro",
    modelType: "llm",
    parameterRules: [
      {
        default: 4096,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "xhigh", "high", "medium", "low", "none"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.1,
      output: 0.5,
    },
    properties: {
      contextSize: 1_050_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gpt-6-luna",
    },
    modelId: "openai/gpt-6-luna",
    modelType: "llm",
    parameterRules: [
      {
        default: 4096,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "xhigh", "high", "medium", "low", "none"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.1,
      output: 0.5,
    },
    properties: {
      contextSize: 1_050_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gpt-5.6-sol-pro",
    },
    modelId: "openai/gpt-5.6-sol-pro",
    modelType: "llm",
    parameterRules: [
      {
        default: 4096,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "xhigh", "high", "medium", "low", "none"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 5,
      output: 30,
    },
    properties: {
      contextSize: 1_050_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gpt-5.6-sol",
    },
    modelId: "openai/gpt-5.6-sol",
    modelType: "llm",
    parameterRules: [
      {
        default: 4096,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "xhigh", "high", "medium", "low", "none"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 5,
      output: 30,
    },
    properties: {
      contextSize: 1_050_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gpt-5.6-terra",
    },
    modelId: "openai/gpt-5.6-terra",
    modelType: "llm",
    parameterRules: [
      {
        default: 4096,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "xhigh", "high", "medium", "low", "none"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 1,
      output: 6,
    },
    properties: {
      contextSize: 1_050_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gpt-5.6-luna",
    },
    modelId: "openai/gpt-5.6-luna",
    modelType: "llm",
    parameterRules: [
      {
        default: 4096,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "xhigh", "high", "medium", "low", "none"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.1,
      output: 0.6,
    },
    properties: {
      contextSize: 1_050_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gpt-chat-latest",
    },
    modelId: "openai/gpt-chat-latest",
    modelType: "llm",
    parameterRules: [
      {
        default: 4096,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 5,
      output: 30,
    },
    properties: {
      contextSize: 400_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gpt-5.1",
    },
    modelId: "openai/gpt-5.1",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["high", "medium", "low", "minimal"],
        type: "string",
      },
      {
        help: {
          en: "Controls the verbosity and length of the model response. Lower values produce more concise responses, while higher values produce more detailed and comprehensive responses.  (Default: medium)",
          "zh-CN":
            "控制模型响应的详细程度和长度。值越小，响应越简洁；值越大，响应越详细和全面。 (Default: medium)",
        },
        label: {
          en: "Verbosity",
          "zh-CN": "回复详细度",
        },
        name: "verbosity",
        options: ["low", "medium", "high"],
        type: "string",
      },
      {
        default: false,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: false,
        help: {
          en: "Whether to return log probabilities of the output tokens",
          "zh-CN": "是否返回输出token的对数概率",
        },
        label: {
          en: "Return log probabilities",
          "zh-CN": "返回对数概率",
        },
        name: "logprobs",
        type: "boolean",
      },
      {
        default: 0,
        help: {
          en: "Number of most likely tokens to return at each token position",
          "zh-CN": "为每个token位置返回最有可能的token数量",
        },
        label: {
          en: "Number of most likely tokens to return",
          "zh-CN": "返回最高概率的token数量",
        },
        max: 20,
        min: 0,
        name: "top_logprobs",
        type: "int",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 1.25,
      output: 10,
    },
    properties: {
      contextSize: 400_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: true,
    },
    label: {
      en: "gpt-5.1-chat",
    },
    modelId: "openai/gpt-5.1-chat",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
      {
        default: false,
        help: {
          en: "Whether to return log probabilities of the output tokens",
          "zh-CN": "是否返回输出token的对数概率",
        },
        label: {
          en: "Return log probabilities",
          "zh-CN": "返回对数概率",
        },
        name: "logprobs",
        type: "boolean",
      },
      {
        default: 0,
        help: {
          en: "Number of most likely tokens to return at each token position",
          "zh-CN": "为每个token位置返回最有可能的token数量",
        },
        label: {
          en: "Number of most likely tokens to return",
          "zh-CN": "返回最高概率的token数量",
        },
        max: 20,
        min: 0,
        name: "top_logprobs",
        type: "int",
      },
    ],
    pricing: {
      currency: "USD",
      input: 1.25,
      output: 10,
    },
    properties: {
      contextSize: 128_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gpt-5",
    },
    modelId: "openai/gpt-5",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["high", "medium", "low", "minimal"],
        type: "string",
      },
      {
        help: {
          en: "Controls the verbosity and length of the model response. Lower values produce more concise responses, while higher values produce more detailed and comprehensive responses.  (Default: medium)",
          "zh-CN":
            "控制模型响应的详细程度和长度。值越小，响应越简洁；值越大，响应越详细和全面。 (Default: medium)",
        },
        label: {
          en: "Verbosity",
          "zh-CN": "回复详细度",
        },
        name: "verbosity",
        options: ["low", "medium", "high"],
        type: "string",
      },
      {
        default: false,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: false,
        help: {
          en: "Whether to return log probabilities of the output tokens",
          "zh-CN": "是否返回输出token的对数概率",
        },
        label: {
          en: "Return log probabilities",
          "zh-CN": "返回对数概率",
        },
        name: "logprobs",
        type: "boolean",
      },
      {
        default: 0,
        help: {
          en: "Number of most likely tokens to return at each token position",
          "zh-CN": "为每个token位置返回最有可能的token数量",
        },
        label: {
          en: "Number of most likely tokens to return",
          "zh-CN": "返回最高概率的token数量",
        },
        max: 20,
        min: 0,
        name: "top_logprobs",
        type: "int",
      },
    ],
    pricing: {
      currency: "USD",
      input: 1.25,
      output: 10,
    },
    properties: {
      contextSize: 400_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: true,
    },
    label: {
      en: "gpt-5-chat",
    },
    modelId: "openai/gpt-5-chat",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
      {
        default: false,
        help: {
          en: "Whether to return log probabilities of the output tokens",
          "zh-CN": "是否返回输出token的对数概率",
        },
        label: {
          en: "Return log probabilities",
          "zh-CN": "返回对数概率",
        },
        name: "logprobs",
        type: "boolean",
      },
      {
        default: 0,
        help: {
          en: "Number of most likely tokens to return at each token position",
          "zh-CN": "为每个token位置返回最有可能的token数量",
        },
        label: {
          en: "Number of most likely tokens to return",
          "zh-CN": "返回最高概率的token数量",
        },
        max: 20,
        min: 0,
        name: "top_logprobs",
        type: "int",
      },
    ],
    pricing: {
      currency: "USD",
      input: 1.25,
      output: 10,
    },
    properties: {
      contextSize: 128_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gpt-5-mini",
    },
    modelId: "openai/gpt-5-mini",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["high", "medium", "low", "minimal"],
        type: "string",
      },
      {
        help: {
          en: "Controls the verbosity and length of the model response. Lower values produce more concise responses, while higher values produce more detailed and comprehensive responses.  (Default: medium)",
          "zh-CN":
            "控制模型响应的详细程度和长度。值越小，响应越简洁；值越大，响应越详细和全面。 (Default: medium)",
        },
        label: {
          en: "Verbosity",
          "zh-CN": "回复详细度",
        },
        name: "verbosity",
        options: ["low", "medium", "high"],
        type: "string",
      },
      {
        default: false,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: false,
        help: {
          en: "Whether to return log probabilities of the output tokens",
          "zh-CN": "是否返回输出token的对数概率",
        },
        label: {
          en: "Return log probabilities",
          "zh-CN": "返回对数概率",
        },
        name: "logprobs",
        type: "boolean",
      },
      {
        default: 0,
        help: {
          en: "Number of most likely tokens to return at each token position",
          "zh-CN": "为每个token位置返回最有可能的token数量",
        },
        label: {
          en: "Number of most likely tokens to return",
          "zh-CN": "返回最高概率的token数量",
        },
        max: 20,
        min: 0,
        name: "top_logprobs",
        type: "int",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.25,
      output: 2,
    },
    properties: {
      contextSize: 400_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gpt-5-nano",
    },
    modelId: "openai/gpt-5-nano",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["high", "medium", "low", "minimal"],
        type: "string",
      },
      {
        help: {
          en: "Controls the verbosity and length of the model response. Lower values produce more concise responses, while higher values produce more detailed and comprehensive responses.  (Default: medium)",
          "zh-CN":
            "控制模型响应的详细程度和长度。值越小，响应越简洁；值越大，响应越详细和全面。 (Default: medium)",
        },
        label: {
          en: "Verbosity",
          "zh-CN": "回复详细度",
        },
        name: "verbosity",
        options: ["low", "medium", "high"],
        type: "string",
      },
      {
        default: false,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: false,
        help: {
          en: "Whether to return log probabilities of the output tokens",
          "zh-CN": "是否返回输出token的对数概率",
        },
        label: {
          en: "Return log probabilities",
          "zh-CN": "返回对数概率",
        },
        name: "logprobs",
        type: "boolean",
      },
      {
        default: 0,
        help: {
          en: "Number of most likely tokens to return at each token position",
          "zh-CN": "为每个token位置返回最有可能的token数量",
        },
        label: {
          en: "Number of most likely tokens to return",
          "zh-CN": "返回最高概率的token数量",
        },
        max: 20,
        min: 0,
        name: "top_logprobs",
        type: "int",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.05,
      output: 0.4,
    },
    properties: {
      contextSize: 400_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "o4-mini-high",
    },
    modelId: "openai/o4-mini-high",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 100_000,
        max: 100_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "response_format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 1.1,
      output: 4.4,
    },
    properties: {
      contextSize: 200_000,
      defaultMaxTokens: 100_000,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "o3-mini-high",
    },
    modelId: "openai/o3-mini-high",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 100_000,
        max: 100_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "response_format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 1.1,
      output: 4.4,
    },
    properties: {
      contextSize: 200_000,
      defaultMaxTokens: 100_000,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "o3-mini",
    },
    modelId: "openai/o3-mini",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 512,
        max: 100_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "response_format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 1.1,
      output: 4.4,
    },
    properties: {
      contextSize: 200_000,
      defaultMaxTokens: 512,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "o3-mini-2025-01-31",
    },
    modelId: "openai/o3-mini-2025-01-31",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 512,
        max: 100_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "response_format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 1.1,
      output: 4.4,
    },
    properties: {
      contextSize: 200_000,
      defaultMaxTokens: 512,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gpt-4o-2024-11-20",
      "zh-CN": "gpt-4o-2024-11-20",
    },
    modelId: "openai/gpt-4o-2024-11-20",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 512,
        max: 16_384,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 2.5,
      output: 10,
    },
    properties: {
      contextSize: 128_000,
      defaultMaxTokens: 512,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gpt-4o",
    },
    modelId: "openai/gpt-4o",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 512,
        max: 4096,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 5,
      output: 15,
    },
    properties: {
      contextSize: 128_000,
      defaultMaxTokens: 512,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gpt-4o-mini",
    },
    modelId: "openai/gpt-4o-mini",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 512,
        max: 16_384,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.15,
      output: 0.6,
    },
    properties: {
      contextSize: 128_000,
      defaultMaxTokens: 512,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "gpt-4",
    },
    modelId: "openai/gpt-4",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 512,
        max: 8192,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "If specified, model will make a best effort to sample deterministically, such that repeated requests with the same seed and parameters should return the same result. Determinism is not guaranteed, and you should refer to the system_fingerprint response parameter to monitor changes in the backend.",
          "zh-CN":
            "如果指定，模型将尽最大努力进行确定性采样，使得重复的具有相同种子和参数的请求应该返回相同的结果。不能保证确定性，您应该参考 system_fingerprint 响应参数来监视变化。",
        },
        label: {
          en: "Seed",
          "zh-CN": "种子",
        },
        name: "seed",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 30,
      output: 60,
    },
    properties: {
      contextSize: 8192,
      defaultMaxTokens: 512,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "gpt-3.5-turbo",
    },
    modelId: "openai/gpt-3.5-turbo",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 512,
        max: 4096,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.5,
      output: 1.5,
    },
    properties: {
      contextSize: 16_385,
      defaultMaxTokens: 512,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "Claude Fable 5.1",
    },
    modelId: "anthropic/claude-fable-5.1",
    modelType: "llm",
    parameterRules: [
      {
        default: 4096,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "xhigh", "high", "medium", "low"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 10,
      output: 50,
    },
    properties: {
      contextSize: 1_000_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "Claude Fable 5",
    },
    modelId: "anthropic/claude-fable-5",
    modelType: "llm",
    parameterRules: [
      {
        default: 4096,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "xhigh", "high", "medium", "low"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 10,
      output: 50,
    },
    properties: {
      contextSize: 1_000_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "Claude Opus 5.5",
    },
    modelId: "anthropic/claude-opus-5.5",
    modelType: "llm",
    parameterRules: [
      {
        default: 4096,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "xhigh", "high", "medium", "low"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 4,
      output: 20,
    },
    properties: {
      contextSize: 1_000_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "Claude Sonnet 5.5",
    },
    modelId: "anthropic/claude-sonnet-5.5",
    modelType: "llm",
    parameterRules: [
      {
        default: 4096,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "xhigh", "high", "medium", "low"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 2,
      output: 10,
    },
    properties: {
      contextSize: 1_000_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "Claude Haiku 5.5",
    },
    modelId: "anthropic/claude-haiku-5.5",
    modelType: "llm",
    parameterRules: [
      {
        default: 4096,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "xhigh", "high", "medium", "low"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.1,
      output: 0.5,
    },
    properties: {
      contextSize: 1_000_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "Claude Opus 5",
    },
    modelId: "anthropic/claude-opus-5",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        default: 4096,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "xhigh", "high", "medium", "low"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 5,
      output: 25,
    },
    properties: {
      contextSize: 1_000_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "Claude Opus 5 (Fast)",
    },
    modelId: "anthropic/claude-opus-5-fast",
    modelType: "llm",
    parameterRules: [
      {
        default: 4096,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "xhigh", "high", "medium", "low"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 10,
      output: 50,
    },
    properties: {
      contextSize: 1_000_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "Claude Opus 4.6",
      "zh-CN": "Claude Opus 4.6",
    },
    modelId: "anthropic/claude-opus-4.6",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "The randomness of the model's output.",
          "zh-CN": "模型生成文本的随机性。",
        },
        label: {
          en: "Temperature",
          "zh-CN": "温度",
        },
        max: 2,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: false,
        help: {
          en: "Controls the model's thinking capability. When enabled, temperature, top_p and top_k will be disabled.",
          "zh-CN":
            "控制模型的推理能力。启用时，temperature、top_p和top_k将被禁用。",
        },
        label: {
          en: "Thinking Mode",
          "zh-CN": "推理模式",
        },
        name: "enable_thinking",
        type: "boolean",
      },
      {
        default: 2000,
        help: {
          en: "The budget limit for thinking (minimum 1024), must be less than max_tokens. Only valid in thinking mode.",
          "zh-CN":
            "推理的预算限制（最小1024），必须小于max_tokens。仅在推理模式时有效。",
        },
        label: {
          en: "Thinking Budget",
          "zh-CN": "推理预算",
        },
        max: 64_000,
        min: 1,
        name: "reasoning_budget",
        type: "int",
      },
      {
        default: 64_000,
        max: 64_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        name: "response_format",
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 5,
      output: 25,
    },
    properties: {
      contextSize: 1_000_000,
      defaultMaxTokens: 64_000,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "Claude Opus 4.5",
      "zh-CN": "Claude Opus 4.5",
    },
    modelId: "anthropic/claude-opus-4.5",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "The randomness of the model's output.",
          "zh-CN": "模型生成文本的随机性。",
        },
        label: {
          en: "Temperature",
          "zh-CN": "温度",
        },
        max: 2,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: false,
        help: {
          en: "Controls the model's thinking capability. When enabled, temperature, top_p and top_k will be disabled.",
          "zh-CN":
            "控制模型的推理能力。启用时，temperature、top_p和top_k将被禁用。",
        },
        label: {
          en: "Thinking Mode",
          "zh-CN": "推理模式",
        },
        name: "enable_thinking",
        type: "boolean",
      },
      {
        default: 2000,
        help: {
          en: "The budget limit for thinking (minimum 1024), must be less than max_tokens. Only valid in thinking mode.",
          "zh-CN":
            "推理的预算限制（最小1024），必须小于max_tokens。仅在推理模式时有效。",
        },
        label: {
          en: "Thinking Budget",
          "zh-CN": "推理预算",
        },
        max: 32_000,
        min: 1024,
        name: "reasoning_budget",
        type: "int",
      },
      {
        default: 32_000,
        max: 32_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        name: "response_format",
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 5,
      output: 25,
    },
    properties: {
      contextSize: 200_000,
      defaultMaxTokens: 32_000,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "claude-opus-4",
    },
    modelId: "anthropic/claude-opus-4",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "Control the diversity and randomness of generated results. The smaller the value, the more rigorous it is; the larger the value, the more divergent it is.",
          "zh-CN":
            "控制生成结果的多样性和随机性。数值越小，越严谨；数值越大，越发散。",
        },
        max: 1,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: 4096,
        help: {
          en: "Specifies the upper limit on the length of generated results. If the generated results are truncated, you can increase this parameter.",
          "zh-CN": "指定生成结果长度的上限。如果生成结果截断，可以调大该参数。",
        },
        max: 8192,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        default: 1,
        help: {
          en: "Control the randomness of generated results. The smaller the value, the weaker the randomness; the larger the value, the stronger the randomness. Generally speaking, you can adjust one of the two parameters top_p and temperature.",
          "zh-CN":
            "控制生成结果的随机性。数值越小，随机性越弱；数值越大，随机性越强。一般而言，top_p 和 temperature 两个参数选择一个进行调整即可。",
        },
        max: 1,
        min: 0,
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
    ],
    pricing: {
      currency: "USD",
      input: 15,
      output: 75,
    },
    properties: {
      contextSize: 200_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "claude-opus-4.1",
    },
    modelId: "anthropic/claude-opus-4.1",
    modelType: "llm",
    parameterRules: [
      {
        default: false,
        help: {
          en: "Controls the model's thinking capability. When enabled, temperature, top_p and top_k will be disabled.",
          "zh-CN":
            "控制模型的推理能力。启用时，temperature、top_p和top_k将被禁用。",
        },
        label: {
          en: "Thinking Mode",
          "zh-CN": "推理模式",
        },
        name: "thinking",
        type: "boolean",
      },
      {
        default: 1024,
        help: {
          en: "Budget limit for thinking (minimum 1024), must be less than max_tokens. Only available when thinking mode is enabled.",
          "zh-CN":
            "推理的预算限制（最小1024），必须小于max_tokens。仅在推理模式启用时可用。",
        },
        label: {
          en: "Thinking Budget",
          "zh-CN": "推理预算",
        },
        max: 64_000,
        min: 0,
        name: "thinking_budget",
        type: "int",
      },
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: 32_000,
        max: 32_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        name: "response_format",
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 15,
      output: 75,
    },
    properties: {
      contextSize: 200_000,
      defaultMaxTokens: 32_000,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "Claude Sonnet 5",
    },
    modelId: "anthropic/claude-sonnet-5",
    modelType: "llm",
    parameterRules: [
      {
        default: 4096,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "xhigh", "high", "medium", "low"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 2,
      output: 10,
    },
    properties: {
      contextSize: 1_000_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "Claude Sonnet 4.6",
      "zh-CN": "Claude Sonnet 4.6",
    },
    modelId: "anthropic/claude-sonnet-4.6",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "The randomness of the model's output.",
          "zh-CN": "模型生成文本的随机性。",
        },
        label: {
          en: "Temperature",
          "zh-CN": "温度",
        },
        max: 2,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: false,
        help: {
          en: "Controls the model's thinking capability. When enabled, temperature, top_p and top_k will be disabled.",
          "zh-CN":
            "控制模型的推理能力。启用时，temperature、top_p和top_k将被禁用。",
        },
        label: {
          en: "Thinking Mode",
          "zh-CN": "推理模式",
        },
        name: "enable_thinking",
        type: "boolean",
      },
      {
        default: 2000,
        help: {
          en: "The budget limit for thinking (minimum 1024), must be less than max_tokens. Only valid in thinking mode.",
          "zh-CN":
            "推理的预算限制（最小1024），必须小于max_tokens。仅在推理模式时有效。",
        },
        label: {
          en: "Thinking Budget",
          "zh-CN": "推理预算",
        },
        max: 64_000,
        min: 1,
        name: "reasoning_budget",
        type: "int",
      },
      {
        default: 64_000,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        name: "response_format",
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 3,
      output: 15,
    },
    properties: {
      contextSize: 1_000_000,
      defaultMaxTokens: 64_000,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "Claude Sonnet 4.5",
      "zh-CN": "Claude Sonnet 4.5",
    },
    modelId: "anthropic/claude-sonnet-4.5",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "The randomness of the model's output.",
          "zh-CN": "模型生成文本的随机性。",
        },
        label: {
          en: "Temperature",
          "zh-CN": "温度",
        },
        max: 2,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: false,
        help: {
          en: "Controls the model's thinking capability. When enabled, temperature, top_p and top_k will be disabled.",
          "zh-CN":
            "控制模型的推理能力。启用时，temperature、top_p和top_k将被禁用。",
        },
        label: {
          en: "Thinking Mode",
          "zh-CN": "推理模式",
        },
        name: "enable_thinking",
        type: "boolean",
      },
      {
        default: 2000,
        help: {
          en: "The budget limit for thinking (minimum 1024), must be less than max_tokens. Only valid in thinking mode.",
          "zh-CN":
            "推理的预算限制（最小1024），必须小于max_tokens。仅在推理模式时有效。",
        },
        label: {
          en: "Thinking Budget",
          "zh-CN": "推理预算",
        },
        max: 64_000,
        min: 1024,
        name: "reasoning_budget",
        type: "int",
      },
      {
        default: 64_000,
        max: 64_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        name: "response_format",
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 3,
      output: 15,
    },
    properties: {
      contextSize: 1_000_000,
      defaultMaxTokens: 64_000,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "claude-sonnet-4",
    },
    modelId: "anthropic/claude-sonnet-4",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: 8192,
        max: 64_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        name: "response_format",
        type: "string",
      },
      {
        help: {
          en: "Reasoning budget, in tokens",
          "zh-CN": "思考预算，单位为 token",
        },
        label: {
          en: "Reasoning budget",
          "zh-CN": "思考预算",
        },
        max: 64_000,
        min: 1024,
        name: "reasoning_budget",
        type: "int",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 3,
      output: 15,
    },
    properties: {
      contextSize: 200_000,
      defaultMaxTokens: 8192,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "claude-haiku-4.5",
      "zh-CN": "claude-haiku-4.5",
    },
    modelId: "anthropic/claude-haiku-4.5",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        max: 1,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        default: 1024,
        max: 200_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 1000,
      output: 5000,
    },
    properties: {
      contextSize: 200_000,
      defaultMaxTokens: 1024,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gemini-3.8-flash",
    },
    modelId: "google/gemini-3.8-flash",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        default: 4096,
        max: 65_536,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["high", "medium", "low"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.375,
      output: 1.875,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gemini-3.7-flash",
    },
    modelId: "google/gemini-3.7-flash",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        default: 4096,
        max: 65_536,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["high", "medium", "low"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.375,
      output: 1.875,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gemini-3.5-flash-lite",
    },
    modelId: "google/gemini-3.5-flash-lite",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        default: 4096,
        max: 65_536,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["high", "medium", "low", "minimal"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.3,
      output: 2.5,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gemini-3.1-pro-preview",
    },
    modelId: "google/gemini-3.1-pro-preview",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        name: "temperature",
        type: "float",
      },
      {
        default: 0.95,
        name: "top_p",
        type: "float",
      },
      {
        default: 65_536,
        max: 65_536,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["high", "low"],
        type: "string",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 2,
      output: 12,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 65_536,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gemini-3.1-flash-lite-preview",
    },
    modelId: "google/gemini-3.1-flash-lite-preview",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        name: "temperature",
        type: "float",
      },
      {
        default: 0.95,
        name: "top_p",
        type: "float",
      },
      {
        default: 65_536,
        max: 65_536,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["high", "low"],
        type: "string",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.25,
      output: 1.5,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 65_536,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gemini-3-flash-preview",
    },
    modelId: "google/gemini-3-flash-preview",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        name: "temperature",
        type: "float",
      },
      {
        default: 0.95,
        name: "top_p",
        type: "float",
      },
      {
        default: 65_536,
        max: 65_536,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["high", "medium", "low", "minimal"],
        type: "string",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.5,
      output: 3,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 65_536,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gemini-2.5-pro",
    },
    modelId: "google/gemini-2.5-pro",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        name: "temperature",
        type: "float",
      },
      {
        default: 0.95,
        name: "top_p",
        type: "float",
      },
      {
        default: 65_536,
        max: 65_536,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        default: "dynamic",
        help: {
          en: "Switch thinking mode.",
          "zh-CN": "切换思考模式。",
        },
        label: {
          en: "Thinking mode",
          "zh-CN": "思考模式",
        },
        name: "enable_thinking",
        options: ["dynamic", "manual"],
        type: "string",
      },
      {
        help: {
          en: "Reasoning budget, in tokens",
          "zh-CN": "思考预算，单位为 token",
        },
        label: {
          en: "Reasoning budget",
          "zh-CN": "思考预算",
        },
        max: 32_768,
        min: 128,
        name: "reasoning_budget",
        type: "int",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 1.25,
      output: 10,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 65_536,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gemini-2.5-flash",
    },
    modelId: "google/gemini-2.5-flash",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        name: "temperature",
        type: "float",
      },
      {
        default: 0.95,
        name: "top_p",
        type: "float",
      },
      {
        default: 65_536,
        max: 65_536,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        default: "dynamic",
        help: {
          en: "Whether to enable thinking mode.",
          "zh-CN": "是否开启思考模式。",
        },
        label: {
          en: "Thinking mode",
          "zh-CN": "思考模式",
        },
        name: "enable_thinking",
        options: ["dynamic", "manual"],
        type: "string",
      },
      {
        help: {
          en: "Reasoning budget, in tokens",
          "zh-CN": "思考预算，单位为 token",
        },
        label: {
          en: "Reasoning budget",
          "zh-CN": "思考预算",
        },
        max: 24_576,
        min: 0,
        name: "reasoning_budget",
        type: "int",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.3,
      output: 2.5,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 65_536,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gemini-2.5-flash-lite",
    },
    modelId: "google/gemini-2.5-flash-lite",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        name: "temperature",
        type: "float",
      },
      {
        default: 0.95,
        name: "top_p",
        type: "float",
      },
      {
        default: 65_536,
        max: 65_536,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        default: "dynamic",
        help: {
          en: "Switch thinking mode.",
          "zh-CN": "切换思考模式。",
        },
        label: {
          en: "Thinking mode",
          "zh-CN": "思考模式",
        },
        name: "enable_thinking",
        options: ["dynamic", "manual"],
        type: "string",
      },
      {
        help: {
          en: "Reasoning budget, in tokens",
          "zh-CN": "思考预算，单位为 token",
        },
        label: {
          en: "Reasoning budget",
          "zh-CN": "思考预算",
        },
        max: 32_768,
        min: 128,
        name: "reasoning_budget",
        type: "int",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.1,
      output: 0.4,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 65_536,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gemma-4-31b-it",
    },
    modelId: "google/gemma-4-31b-it",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 4096,
        max: 8192,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.14,
      output: 0.4,
    },
    properties: {
      contextSize: 256_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gemma-4-26b-a4b-it",
    },
    modelId: "google/gemma-4-26b-a4b-it",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 4096,
        max: 8192,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.13,
      output: 0.4,
    },
    properties: {
      contextSize: 256_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "llama-3.2-1b-instruct",
      "zh-CN": "llama-3.2-1b-instruct",
    },
    modelId: "meta-llama/llama-3.2-1b-instruct",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "max_tokens",
        type: "int",
      },
      {
        default: "None",
        help: {
          en: "Context Length Exceeded Behavior",
          "zh-CN": "上下文长度超出行为",
        },
        label: {
          en: "Context Length Exceeded Behavior",
          "zh-CN": "上下文长度超出行为",
        },
        name: "context_length_exceeded_behavior",
        options: ["None", "truncate", "error"],
        type: "string",
      },
      {
        name: "response_format",
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.01,
      output: 0.02,
    },
    properties: {
      contextSize: 131_072,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "llama-3.2-3b-instruct",
      "zh-CN": "llama-3.2-3b-instruct",
    },
    modelId: "meta-llama/llama-3.2-3b-instruct",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "max_tokens",
        type: "int",
      },
      {
        default: "None",
        help: {
          en: "Context Length Exceeded Behavior",
          "zh-CN": "上下文长度超出行为",
        },
        label: {
          en: "Context Length Exceeded Behavior",
          "zh-CN": "上下文长度超出行为",
        },
        name: "context_length_exceeded_behavior",
        options: ["None", "truncate", "error"],
        type: "string",
      },
      {
        name: "response_format",
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.03,
      output: 0.05,
    },
    properties: {
      contextSize: 131_072,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "llama-3.1-70b-instruct",
    },
    modelId: "meta-llama/llama-3.1-70b-instruct",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: 512,
        max: 131_072,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.52,
      output: 0.75,
    },
    properties: {
      contextSize: 131_072,
      defaultMaxTokens: 512,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "llama-3.1-8b-instruct",
    },
    modelId: "meta-llama/llama-3.1-8b-instruct",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: 512,
        max: 131_072,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.06,
      output: 0.06,
    },
    properties: {
      contextSize: 131_072,
      defaultMaxTokens: 512,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "mixtral-8x22b-instruct",
    },
    modelId: "mistralai/mixtral-8x22b-instruct",
    modelType: "llm",
    parameterRules: [
      {
        default: 0.7,
        max: 1,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: 1,
        max: 1,
        min: 0,
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: 1024,
        max: 8000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.65,
      output: 0.65,
    },
    properties: {
      contextSize: 64_000,
      defaultMaxTokens: 1024,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "qwen-2.5-72b-instruct",
    },
    modelId: "qwen/qwen-2.5-72b-instruct",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        default: 512,
        help: {
          en: "Specifies the upper limit on the length of generated results. If the generated results are truncated, you can increase this parameter.",
          "zh-CN": "指定生成结果长度的上限。如果生成结果截断，可以调大该参数。",
        },
        max: 8192,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.35,
      output: 0.4,
    },
    properties: {
      contextSize: 131_072,
      defaultMaxTokens: 512,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "qwen3.8-max",
    },
    modelId: "qwen/qwen3.8-max",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        default: 4096,
        max: 131_072,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["xhigh", "high", "medium", "low", "minimal"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 2,
      output: 6,
    },
    properties: {
      contextSize: 1_000_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "qwen3.8-2.4t-a95b",
    },
    modelId: "qwen/qwen3.8-2.4t-a95b",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        default: 4096,
        max: 262_144,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["xhigh", "medium", "low"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 2,
      output: 6,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "qwen3.7-max",
    },
    modelId: "qwen/qwen3.7-max",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        default: 4096,
        max: 65_536,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to enable the default thinking mode",
          "zh-CN": "是否开启默认思考模式",
        },
        label: {
          en: "Enable thinking mode",
          "zh-CN": "开启思考模式",
        },
        name: "enable_thinking",
        type: "boolean",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 1.475,
      output: 4.425,
    },
    properties: {
      contextSize: 1_000_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "qwen3.7-plus",
    },
    modelId: "qwen/qwen3.7-plus",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        default: 4096,
        max: 65_536,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to enable the default thinking mode",
          "zh-CN": "是否开启默认思考模式",
        },
        label: {
          en: "Enable thinking mode",
          "zh-CN": "开启思考模式",
        },
        name: "enable_thinking",
        type: "boolean",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.32,
      output: 1.28,
    },
    properties: {
      contextSize: 1_000_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "Qwen3 Max",
      "zh-CN": "Qwen3 Max",
    },
    modelId: "qwen/qwen3-max",
    modelType: "llm",
    parameterRules: [
      {
        default: 0.7,
        max: 1,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        default: 1024,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "CNY",
      input: 200,
      output: 200,
    },
    properties: {
      contextSize: 128_000,
      defaultMaxTokens: 1024,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "qwen3.6-max-preview",
    },
    modelId: "qwen/qwen3.6-max-preview",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        default: 4096,
        max: 65_536,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to enable the default thinking mode",
          "zh-CN": "是否开启默认思考模式",
        },
        label: {
          en: "Enable thinking mode",
          "zh-CN": "开启思考模式",
        },
        name: "enable_thinking",
        type: "boolean",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 1.04,
      output: 6.24,
    },
    properties: {
      contextSize: 262_144,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "qwen3.6-plus",
    },
    modelId: "qwen/qwen3.6-plus",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        default: 4096,
        max: 65_536,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to enable the default thinking mode",
          "zh-CN": "是否开启默认思考模式",
        },
        label: {
          en: "Enable thinking mode",
          "zh-CN": "开启思考模式",
        },
        name: "enable_thinking",
        type: "boolean",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.325,
      output: 1.95,
    },
    properties: {
      contextSize: 1_000_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "qwen3.6-flash",
    },
    modelId: "qwen/qwen3.6-flash",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        default: 4096,
        max: 65_536,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to enable the default thinking mode",
          "zh-CN": "是否开启默认思考模式",
        },
        label: {
          en: "Enable thinking mode",
          "zh-CN": "开启思考模式",
        },
        name: "enable_thinking",
        type: "boolean",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.25,
      output: 1.5,
    },
    properties: {
      contextSize: 1_000_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "qwen3.6-35b-a3b",
    },
    modelId: "qwen/qwen3.6-35b-a3b",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        default: 4096,
        max: 65_536,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        max: 2,
        min: -2,
        name: "frequency_penalty",
        type: "float",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to enable the default thinking mode",
          "zh-CN": "是否开启默认思考模式",
        },
        label: {
          en: "Enable thinking mode",
          "zh-CN": "开启思考模式",
        },
        name: "enable_thinking",
        type: "boolean",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.15,
      output: 1,
    },
    properties: {
      contextSize: 262_144,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "qwen3.6-27b",
    },
    modelId: "qwen/qwen3.6-27b",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        default: 4096,
        max: 65_536,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        max: 2,
        min: -2,
        name: "frequency_penalty",
        type: "float",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to enable the default thinking mode",
          "zh-CN": "是否开启默认思考模式",
        },
        label: {
          en: "Enable thinking mode",
          "zh-CN": "开启思考模式",
        },
        name: "enable_thinking",
        type: "boolean",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.32,
      output: 3.2,
    },
    properties: {
      contextSize: 262_144,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "deepseek-v4-pro-0813",
    },
    modelId: "deepseek/deepseek-v4-pro-0813",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        default: 4096,
        max: 384_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "high", "low"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 1.32,
      output: 3.96,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "deepseek-v4-flash-0731",
    },
    modelId: "deepseek/deepseek-v4-flash-0731",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        default: 4096,
        max: 393_216,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "high", "low"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.14,
      output: 0.28,
    },
    properties: {
      contextSize: 1_310_720,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "deepseek-v4-pro",
    },
    modelId: "deepseek/deepseek-v4-pro",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "Control the diversity and randomness of generated results. The smaller the value, the more rigorous it is; the larger the value, the more divergent it is.",
          "zh-CN":
            "控制生成结果的多样性和随机性。数值越小，越严谨；数值越大，越发散。",
        },
        max: 2,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: 4096,
        help: {
          en: "Specifies the upper limit on the length of generated results. If the generated results are truncated, you can increase this parameter.",
          "zh-CN": "指定生成结果长度的上限。如果生成结果截断，可以调大该参数。",
        },
        max: 32_768,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        default: 1,
        help: {
          en: "Control the randomness of generated results. The smaller the value, the weaker the randomness; the larger the value, the stronger the randomness. Generally speaking, you can adjust one of the two parameters top_p and temperature.",
          "zh-CN":
            "控制生成结果的随机性。数值越小，随机性越弱；数值越大，随机性越强。一般而言，top_p 和 temperature 两个参数选择一个进行调整即可。",
        },
        max: 1,
        min: 0.01,
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: 0,
        help: {
          en: "A number between -2.0 and 2.0. If the value is positive, new tokens are penalized based on their frequency of occurrence in existing text, reducing the likelihood that the model will repeat the same content.",
          "zh-CN":
            "介于 -2.0 和 2.0 之间的数字。如果该值为正，那么新 token 会根据其在已有文本中的出现频率受到相应的惩罚，降低模型重复相同内容的可能性。",
        },
        max: 2,
        min: -2,
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: false,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 1.74,
      output: 3.48,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "deepseek-v4-flash",
    },
    modelId: "deepseek/deepseek-v4-flash",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "Control the diversity and randomness of generated results. The smaller the value, the more rigorous it is; the larger the value, the more divergent it is.",
          "zh-CN":
            "控制生成结果的多样性和随机性。数值越小，越严谨；数值越大，越发散。",
        },
        max: 2,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: 4096,
        help: {
          en: "Specifies the upper limit on the length of generated results. If the generated results are truncated, you can increase this parameter.",
          "zh-CN": "指定生成结果长度的上限。如果生成结果截断，可以调大该参数。",
        },
        max: 32_768,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        default: 1,
        help: {
          en: "Control the randomness of generated results. The smaller the value, the weaker the randomness; the larger the value, the stronger the randomness. Generally speaking, you can adjust one of the two parameters top_p and temperature.",
          "zh-CN":
            "控制生成结果的随机性。数值越小，随机性越弱；数值越大，随机性越强。一般而言，top_p 和 temperature 两个参数选择一个进行调整即可。",
        },
        max: 1,
        min: 0.01,
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: 0,
        help: {
          en: "A number between -2.0 and 2.0. If the value is positive, new tokens are penalized based on their frequency of occurrence in existing text, reducing the likelihood that the model will repeat the same content.",
          "zh-CN":
            "介于 -2.0 和 2.0 之间的数字。如果该值为正，那么新 token 会根据其在已有文本中的出现频率受到相应的惩罚，降低模型重复相同内容的可能性。",
        },
        max: 2,
        min: -2,
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: false,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.14,
      output: 0.28,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "deepseek-chat (DeepSeek V3)",
    },
    modelId: "deepseek/deepseek-chat",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "Control the diversity and randomness of generated results. The smaller the value, the more rigorous it is; the larger the value, the more divergent it is.",
          "zh-CN":
            "控制生成结果的多样性和随机性。数值越小，越严谨；数值越大，越发散。",
        },
        max: 2,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: 4096,
        help: {
          en: "Specifies the upper limit on the length of generated results. If the generated results are truncated, you can increase this parameter.",
          "zh-CN": "指定生成结果长度的上限。如果生成结果截断，可以调大该参数。",
        },
        max: 4096,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        default: 1,
        help: {
          en: "Control the randomness of generated results. The smaller the value, the weaker the randomness; the larger the value, the stronger the randomness. Generally speaking, you can adjust one of the two parameters top_p and temperature.",
          "zh-CN":
            "控制生成结果的随机性。数值越小，随机性越弱；数值越大，随机性越强。一般而言，top_p 和 temperature 两个参数选择一个进行调整即可。",
        },
        max: 1,
        min: 0.01,
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: 0,
        help: {
          en: "A number between -2.0 and 2.0. If the value is positive, new tokens are penalized based on their frequency of occurrence in existing text, reducing the likelihood that the model will repeat the same content.",
          "zh-CN":
            "介于 -2.0 和 2.0 之间的数字。如果该值为正，那么新 token 会根据其在已有文本中的出现频率受到相应的惩罚，降低模型重复相同内容的可能性。",
        },
        max: 2,
        min: -2,
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.18,
      output: 0.72,
    },
    properties: {
      contextSize: 163_840,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "deepseek-chat-v3.1",
    },
    modelId: "deepseek/deepseek-chat-v3.1",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "Control the diversity and randomness of generated results. The smaller the value, the more rigorous it is; the larger the value, the more divergent it is.",
          "zh-CN":
            "控制生成结果的多样性和随机性。数值越小，越严谨；数值越大，越发散。",
        },
        max: 2,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: 4096,
        help: {
          en: "Specifies the upper limit on the length of generated results. If the generated results are truncated, you can increase this parameter.",
          "zh-CN": "指定生成结果长度的上限。如果生成结果截断，可以调大该参数。",
        },
        max: 8192,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        default: 1,
        help: {
          en: "Control the randomness of generated results. The smaller the value, the weaker the randomness; the larger the value, the stronger the randomness. Generally speaking, you can adjust one of the two parameters top_p and temperature.",
          "zh-CN":
            "控制生成结果的随机性。数值越小，随机性越弱；数值越大，随机性越强。一般而言，top_p 和 temperature 两个参数选择一个进行调整即可。",
        },
        max: 1,
        min: 0.01,
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: 0,
        help: {
          en: "A number between -2.0 and 2.0. If the value is positive, new tokens are penalized based on their frequency of occurrence in existing text, reducing the likelihood that the model will repeat the same content.",
          "zh-CN":
            "介于 -2.0 和 2.0 之间的数字。如果该值为正，那么新 token 会根据其在已有文本中的出现频率受到相应的惩罚，降低模型重复相同内容的可能性。",
        },
        max: 2,
        min: -2,
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: false,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.2,
      output: 0.8,
    },
    properties: {
      contextSize: 163_840,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "deepseek-chat-v3-0324",
    },
    modelId: "deepseek/deepseek-chat-v3-0324",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "Control the diversity and randomness of generated results. The smaller the value, the more rigorous it is; the larger the value, the more divergent it is.",
          "zh-CN":
            "控制生成结果的多样性和随机性。数值越小，越严谨；数值越大，越发散。",
        },
        max: 2,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: 4096,
        help: {
          en: "Specifies the upper limit on the length of generated results. If the generated results are truncated, you can increase this parameter.",
          "zh-CN": "指定生成结果长度的上限。如果生成结果截断，可以调大该参数。",
        },
        max: 8192,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        default: 1,
        help: {
          en: "Control the randomness of generated results. The smaller the value, the weaker the randomness; the larger the value, the stronger the randomness. Generally speaking, you can adjust one of the two parameters top_p and temperature.",
          "zh-CN":
            "控制生成结果的随机性。数值越小，随机性越弱；数值越大，随机性越强。一般而言，top_p 和 temperature 两个参数选择一个进行调整即可。",
        },
        max: 1,
        min: 0.01,
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: 0,
        help: {
          en: "A number between -2.0 and 2.0. If the value is positive, new tokens are penalized based on their frequency of occurrence in existing text, reducing the likelihood that the model will repeat the same content.",
          "zh-CN":
            "介于 -2.0 和 2.0 之间的数字。如果该值为正，那么新 token 会根据其在已有文本中的出现频率受到相应的惩罚，降低模型重复相同内容的可能性。",
        },
        max: 2,
        min: -2,
        name: "frequency_penalty",
        type: "float",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.18,
      output: 0.72,
    },
    properties: {
      contextSize: 163_840,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "deepseek-r1",
    },
    modelId: "deepseek/deepseek-r1",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "Control the diversity and randomness of generated results. The smaller the value, the more rigorous it is; the larger the value, the more divergent it is.",
          "zh-CN":
            "控制生成结果的多样性和随机性。数值越小，越严谨；数值越大，越发散。",
        },
        max: 2,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: 4096,
        help: {
          en: "Specifies the upper limit on the length of generated results. If the generated results are truncated, you can increase this parameter.",
          "zh-CN": "指定生成结果长度的上限。如果生成结果截断，可以调大该参数。",
        },
        max: 8192,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        default: 1,
        help: {
          en: "Control the randomness of generated results. The smaller the value, the weaker the randomness; the larger the value, the stronger the randomness. Generally speaking, you can adjust one of the two parameters top_p and temperature.",
          "zh-CN":
            "控制生成结果的随机性。数值越小，随机性越弱；数值越大，随机性越强。一般而言，top_p 和 temperature 两个参数选择一个进行调整即可。",
        },
        max: 1,
        min: 0.01,
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: false,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.4,
      output: 2,
    },
    properties: {
      contextSize: 163_840,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "deepseek-r1-0528",
    },
    modelId: "deepseek/deepseek-r1-0528",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "Control the diversity and randomness of generated results. The smaller the value, the more rigorous it is; the larger the value, the more divergent it is.",
          "zh-CN":
            "控制生成结果的多样性和随机性。数值越小，越严谨；数值越大，越发散。",
        },
        max: 2,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: 4096,
        help: {
          en: "Specifies the upper limit on the length of generated results. If the generated results are truncated, you can increase this parameter.",
          "zh-CN": "指定生成结果长度的上限。如果生成结果截断，可以调大该参数。",
        },
        max: 8192,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        default: 1,
        help: {
          en: "Control the randomness of generated results. The smaller the value, the weaker the randomness; the larger the value, the stronger the randomness. Generally speaking, you can adjust one of the two parameters top_p and temperature.",
          "zh-CN":
            "控制生成结果的随机性。数值越小，随机性越弱；数值越大，随机性越强。一般而言，top_p 和 temperature 两个参数选择一个进行调整即可。",
        },
        max: 1,
        min: 0.01,
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: false,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.18,
      output: 0.72,
    },
    properties: {
      contextSize: 163_840,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "deepseek-r1-distill-llama-70b",
    },
    modelId: "deepseek/deepseek-r1-distill-llama-70b",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "Control the diversity and randomness of generated results. The smaller the value, the more rigorous it is; the larger the value, the more divergent it is.",
          "zh-CN":
            "控制生成结果的多样性和随机性。数值越小，越严谨；数值越大，越发散。",
        },
        max: 2,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: 4096,
        help: {
          en: "Specifies the upper limit on the length of generated results. If the generated results are truncated, you can increase this parameter.",
          "zh-CN": "指定生成结果长度的上限。如果生成结果截断，可以调大该参数。",
        },
        max: 8192,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        default: 1,
        help: {
          en: "Control the randomness of generated results. The smaller the value, the weaker the randomness; the larger the value, the stronger the randomness. Generally speaking, you can adjust one of the two parameters top_p and temperature.",
          "zh-CN":
            "控制生成结果的随机性。数值越小，随机性越弱；数值越大，随机性越强。一般而言，top_p 和 temperature 两个参数选择一个进行调整即可。",
        },
        max: 1,
        min: 0.01,
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: false,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.033,
      output: 0.133,
    },
    properties: {
      contextSize: 131_072,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "minimax-m3",
      "zh-CN": "minimax-m3",
    },
    modelId: "minimax/minimax-m3",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        max: 1,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        default: 1024,
        max: 1_048_576,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["low", "medium", "high"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.3,
      output: 1.2,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 1024,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "kimi-k3.1-pro",
      "zh-CN": "kimi-k3.1-pro",
    },
    modelId: "moonshotai/kimi-k3.1-pro",
    modelType: "llm",
    parameterRules: [
      {
        default: 4096,
        max: 943_718,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        default: "max",
        help: {
          en: "Controls reasoning effort through OpenRouter.",
          "zh-CN": "控制 OpenRouter 推理强度。",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理强度",
        },
        name: "reasoning_effort",
        options: ["low", "high", "max", "none"],
        type: "string",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 2,
      output: 10,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "kimi-k3",
    },
    modelId: "moonshotai/kimi-k3",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        default: 4096,
        max: 1_048_576,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["max", "high", "low"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 3,
      output: 15,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "kimi-k2-0905",
      "zh-CN": "kimi-k2-0905",
    },
    modelId: "moonshotai/kimi-k2-0905",
    modelType: "llm",
    parameterRules: [
      {
        default: 0.7,
        max: 1,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        default: 1024,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "CNY",
      input: 200,
      output: 200,
    },
    properties: {
      contextSize: 128_000,
      defaultMaxTokens: 1024,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "MiMo-V2.5-Pro",
    },
    modelId: "xiaomi/mimo-v2.5-pro",
    modelType: "llm",
    parameterRules: [
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 1,
      output: 3,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "MiMo-V2.5",
    },
    modelId: "xiaomi/mimo-v2.5",
    modelType: "llm",
    parameterRules: [
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.4,
      output: 2,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "Grok 4.6",
    },
    modelId: "x-ai/grok-4.6",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["xhigh", "high", "medium", "low"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 2,
      output: 6,
    },
    properties: {
      contextSize: 500_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "Grok 4.3",
    },
    modelId: "x-ai/grok-4.3",
    modelType: "llm",
    parameterRules: [
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to enable the default thinking mode",
          "zh-CN": "是否开启默认思考模式",
        },
        label: {
          en: "Enable thinking mode",
          "zh-CN": "开启思考模式",
        },
        name: "enable_thinking",
        type: "boolean",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["high", "medium", "low"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 1.25,
      output: 2.5,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "grok-4.20",
    },
    modelId: "x-ai/grok-4.20",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to enable the default thinking mode",
          "zh-CN": "是否开启默认思考模式",
        },
        label: {
          en: "Enable thinking mode",
          "zh-CN": "开启思考模式",
        },
        name: "enable_thinking",
        type: "boolean",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["high", "medium", "low"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 2,
      output: 6,
    },
    properties: {
      contextSize: 2_000_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "grok-4.20-multi-agent",
    },
    modelId: "x-ai/grok-4.20-multi-agent",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to enable the default thinking mode",
          "zh-CN": "是否开启默认思考模式",
        },
        label: {
          en: "Enable thinking mode",
          "zh-CN": "开启思考模式",
        },
        name: "enable_thinking",
        type: "boolean",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["high", "medium", "low"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 2,
      output: 6,
    },
    properties: {
      contextSize: 2_000_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "glm-5.2",
    },
    modelId: "z-ai/glm-5.2",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        default: 4096,
        max: 262_144,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["xhigh", "high"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: "auto",
        help: {
          en: "auto uses default routing. flex tries flex endpoints first (lower price, can be slower) and only falls back to endpoints priced at or below them, otherwise it returns a capacity error. Without a flex endpoint the request routes normally. Costs shown in Dify use standard prices.",
          "zh-CN":
            "auto 使用默认路由。flex 优先使用 flex 端点（价格更低，可能更慢），只会回退到价格不高于 flex 的端点，否则返回容量错误。没有 flex 端点时按默认方式路由。Dify 中显示的费用按标准价格计算。",
        },
        label: {
          en: "Service Tier",
          "zh-CN": "服务层级",
        },
        name: "service_tier",
        options: ["auto", "flex"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 1.19,
      output: 3.74,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "glm-5.1",
    },
    modelId: "z-ai/glm-5.1",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 4096,
        max: 131_072,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 1.4,
      output: 4.4,
    },
    properties: {
      contextSize: 202_752,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "glm-5v-turbo",
    },
    modelId: "z-ai/glm-5v-turbo",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 4096,
        max: 131_072,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 1.2,
      output: 4,
    },
    properties: {
      contextSize: 202_752,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "chatgpt-4o-latest",
      "zh-CN": "chatgpt-4o-latest",
    },
    modelId: "openai/chatgpt-4o-latest",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 512,
        max: 16_384,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 5,
      output: 15,
    },
    properties: {
      contextSize: 128_000,
      defaultMaxTokens: 512,
      mode: "chat",
    },
  },
  {
    deprecated: true,
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "Claude Opus 4.6 (Fast)",
      "zh-CN": "Claude Opus 4.6 (Fast)",
    },
    modelId: "anthropic/claude-opus-4.6-fast",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "The randomness of the model's output.",
          "zh-CN": "模型生成文本的随机性。",
        },
        label: {
          en: "Temperature",
          "zh-CN": "温度",
        },
        max: 2,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
      {
        default: false,
        help: {
          en: "Controls the model's thinking capability. When enabled, temperature, top_p and top_k will be disabled.",
          "zh-CN":
            "控制模型的推理能力。启用时，temperature、top_p和top_k将被禁用。",
        },
        label: {
          en: "Thinking Mode",
          "zh-CN": "推理模式",
        },
        name: "enable_thinking",
        type: "boolean",
      },
      {
        default: 2000,
        help: {
          en: "The budget limit for thinking (minimum 1024), must be less than max_tokens. Only valid in thinking mode.",
          "zh-CN":
            "推理的预算限制（最小1024），必须小于max_tokens。仅在推理模式时有效。",
        },
        label: {
          en: "Thinking Budget",
          "zh-CN": "推理预算",
        },
        max: 64_000,
        min: 1,
        name: "reasoning_budget",
        type: "int",
      },
      {
        default: 64_000,
        max: 64_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        name: "response_format",
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 30,
      output: 150,
    },
    properties: {
      contextSize: 1_000_000,
      defaultMaxTokens: 64_000,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "command-r-plus",
    },
    modelId: "cohere/command-r-plus",
    modelType: "llm",
    parameterRules: [
      {
        max: 5,
        name: "temperature",
        type: "float",
      },
      {
        default: 0.75,
        max: 0.99,
        min: 0.01,
        name: "top_p",
        type: "float",
      },
      {
        default: 0,
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        max: 500,
        min: 0,
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 1024,
        max: 4096,
        name: "max_tokens",
        type: "int",
      },
    ],
    pricing: {
      currency: "USD",
      input: 3,
      output: 15,
    },
    properties: {
      contextSize: 128_000,
      defaultMaxTokens: 1024,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "command-r",
    },
    modelId: "cohere/command-r",
    modelType: "llm",
    parameterRules: [
      {
        max: 5,
        name: "temperature",
        type: "float",
      },
      {
        default: 0.75,
        max: 0.99,
        min: 0.01,
        name: "top_p",
        type: "float",
      },
      {
        default: 0,
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        max: 500,
        min: 0,
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 1024,
        max: 4096,
        name: "max_tokens",
        type: "int",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.5,
      output: 1.5,
    },
    properties: {
      contextSize: 128_000,
      defaultMaxTokens: 1024,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "deepseek-coder",
    },
    modelId: "deepseek/deepseek-coder",
    modelType: "llm",
    parameterRules: [
      {
        default: 0.5,
        max: 1,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: 1,
        max: 1,
        min: 0,
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: 1024,
        max: 4096,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.14,
      output: 0.28,
    },
    properties: {
      contextSize: 32_000,
      defaultMaxTokens: 1024,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "deepseek-prover-v2",
    },
    modelId: "deepseek/deepseek-prover-v2",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "Control the diversity and randomness of generated results. The smaller the value, the more rigorous it is; the larger the value, the more divergent it is.",
          "zh-CN":
            "控制生成结果的多样性和随机性。数值越小，越严谨；数值越大，越发散。",
        },
        max: 2,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: 4096,
        help: {
          en: "Specifies the upper limit on the length of generated results. If the generated results are truncated, you can increase this parameter.",
          "zh-CN": "指定生成结果长度的上限。如果生成结果截断，可以调大该参数。",
        },
        max: 8192,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        default: 1,
        help: {
          en: "Control the randomness of generated results. The smaller the value, the weaker the randomness; the larger the value, the stronger the randomness. Generally speaking, you can adjust one of the two parameters top_p and temperature.",
          "zh-CN":
            "控制生成结果的随机性。数值越小，随机性越弱；数值越大，随机性越强。一般而言，top_p 和 temperature 两个参数选择一个进行调整即可。",
        },
        max: 1,
        min: 0.01,
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: false,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.5,
      output: 2.18,
    },
    properties: {
      contextSize: 163_840,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "deepseek-r1-0528-qwen3-8b",
    },
    modelId: "deepseek/deepseek-r1-0528-qwen3-8b",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "Control the diversity and randomness of generated results. The smaller the value, the more rigorous it is; the larger the value, the more divergent it is.",
          "zh-CN":
            "控制生成结果的多样性和随机性。数值越小，越严谨；数值越大，越发散。",
        },
        max: 2,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: 4096,
        help: {
          en: "Specifies the upper limit on the length of generated results. If the generated results are truncated, you can increase this parameter.",
          "zh-CN": "指定生成结果长度的上限。如果生成结果截断，可以调大该参数。",
        },
        max: 8192,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        default: 1,
        help: {
          en: "Control the randomness of generated results. The smaller the value, the weaker the randomness; the larger the value, the stronger the randomness. Generally speaking, you can adjust one of the two parameters top_p and temperature.",
          "zh-CN":
            "控制生成结果的随机性。数值越小，随机性越弱；数值越大，随机性越强。一般而言，top_p 和 temperature 两个参数选择一个进行调整即可。",
        },
        max: 1,
        min: 0.01,
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: false,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.01,
      output: 0.02,
    },
    properties: {
      contextSize: 32_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "deepseek-r1-distill-llama-8b",
    },
    modelId: "deepseek/deepseek-r1-distill-llama-8b",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "Control the diversity and randomness of generated results. The smaller the value, the more rigorous it is; the larger the value, the more divergent it is.",
          "zh-CN":
            "控制生成结果的多样性和随机性。数值越小，越严谨；数值越大，越发散。",
        },
        max: 2,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: 4096,
        help: {
          en: "Specifies the upper limit on the length of generated results. If the generated results are truncated, you can increase this parameter.",
          "zh-CN": "指定生成结果长度的上限。如果生成结果截断，可以调大该参数。",
        },
        max: 8192,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        default: 1,
        help: {
          en: "Control the randomness of generated results. The smaller the value, the weaker the randomness; the larger the value, the stronger the randomness. Generally speaking, you can adjust one of the two parameters top_p and temperature.",
          "zh-CN":
            "控制生成结果的随机性。数值越小，随机性越弱；数值越大，随机性越强。一般而言，top_p 和 temperature 两个参数选择一个进行调整即可。",
        },
        max: 1,
        min: 0.01,
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: false,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.04,
      output: 0.04,
    },
    properties: {
      contextSize: 32_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "deepseek-r1-distill-qwen-1.5b",
    },
    modelId: "deepseek/deepseek-r1-distill-qwen-1.5b",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "Control the diversity and randomness of generated results. The smaller the value, the more rigorous it is; the larger the value, the more divergent it is.",
          "zh-CN":
            "控制生成结果的多样性和随机性。数值越小，越严谨；数值越大，越发散。",
        },
        max: 2,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: 4096,
        help: {
          en: "Specifies the upper limit on the length of generated results. If the generated results are truncated, you can increase this parameter.",
          "zh-CN": "指定生成结果长度的上限。如果生成结果截断，可以调大该参数。",
        },
        max: 8192,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        default: 1,
        help: {
          en: "Control the randomness of generated results. The smaller the value, the weaker the randomness; the larger the value, the stronger the randomness. Generally speaking, you can adjust one of the two parameters top_p and temperature.",
          "zh-CN":
            "控制生成结果的随机性。数值越小，随机性越弱；数值越大，随机性越强。一般而言，top_p 和 temperature 两个参数选择一个进行调整即可。",
        },
        max: 1,
        min: 0.01,
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: false,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.18,
      output: 0.18,
    },
    properties: {
      contextSize: 131_072,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "deepseek-r1-distill-qwen-14b",
    },
    modelId: "deepseek/deepseek-r1-distill-qwen-14b",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "Control the diversity and randomness of generated results. The smaller the value, the more rigorous it is; the larger the value, the more divergent it is.",
          "zh-CN":
            "控制生成结果的多样性和随机性。数值越小，越严谨；数值越大，越发散。",
        },
        max: 2,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: 4096,
        help: {
          en: "Specifies the upper limit on the length of generated results. If the generated results are truncated, you can increase this parameter.",
          "zh-CN": "指定生成结果长度的上限。如果生成结果截断，可以调大该参数。",
        },
        max: 8192,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        default: 1,
        help: {
          en: "Control the randomness of generated results. The smaller the value, the weaker the randomness; the larger the value, the stronger the randomness. Generally speaking, you can adjust one of the two parameters top_p and temperature.",
          "zh-CN":
            "控制生成结果的随机性。数值越小，随机性越弱；数值越大，随机性越强。一般而言，top_p 和 temperature 两个参数选择一个进行调整即可。",
        },
        max: 1,
        min: 0.01,
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: false,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.15,
      output: 0.15,
    },
    properties: {
      contextSize: 64_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    deprecated: true,
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "deepseek-r1-distill-qwen-32b",
    },
    modelId: "deepseek/deepseek-r1-distill-qwen-32b",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "Control the diversity and randomness of generated results. The smaller the value, the more rigorous it is; the larger the value, the more divergent it is.",
          "zh-CN":
            "控制生成结果的多样性和随机性。数值越小，越严谨；数值越大，越发散。",
        },
        max: 2,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: 4096,
        help: {
          en: "Specifies the upper limit on the length of generated results. If the generated results are truncated, you can increase this parameter.",
          "zh-CN": "指定生成结果长度的上限。如果生成结果截断，可以调大该参数。",
        },
        max: 8192,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        default: 1,
        help: {
          en: "Control the randomness of generated results. The smaller the value, the weaker the randomness; the larger the value, the stronger the randomness. Generally speaking, you can adjust one of the two parameters top_p and temperature.",
          "zh-CN":
            "控制生成结果的随机性。数值越小，随机性越弱；数值越大，随机性越强。一般而言，top_p 和 temperature 两个参数选择一个进行调整即可。",
        },
        max: 1,
        min: 0.01,
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: false,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.075,
      output: 0.15,
    },
    properties: {
      contextSize: 131_072,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "deepseek-r1-distill-qwen-7b",
    },
    modelId: "deepseek/deepseek-r1-distill-qwen-7b",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "Control the diversity and randomness of generated results. The smaller the value, the more rigorous it is; the larger the value, the more divergent it is.",
          "zh-CN":
            "控制生成结果的多样性和随机性。数值越小，越严谨；数值越大，越发散。",
        },
        max: 2,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: 4096,
        help: {
          en: "Specifies the upper limit on the length of generated results. If the generated results are truncated, you can increase this parameter.",
          "zh-CN": "指定生成结果长度的上限。如果生成结果截断，可以调大该参数。",
        },
        max: 8192,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        default: 1,
        help: {
          en: "Control the randomness of generated results. The smaller the value, the weaker the randomness; the larger the value, the stronger the randomness. Generally speaking, you can adjust one of the two parameters top_p and temperature.",
          "zh-CN":
            "控制生成结果的随机性。数值越小，随机性越弱；数值越大，随机性越强。一般而言，top_p 和 temperature 两个参数选择一个进行调整即可。",
        },
        max: 1,
        min: 0.01,
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: false,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.1,
      output: 0.2,
    },
    properties: {
      contextSize: 131_072,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "deepseek-v3-base",
    },
    modelId: "deepseek/deepseek-v3-base",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        help: {
          en: "Control the diversity and randomness of generated results. The smaller the value, the more rigorous it is; the larger the value, the more divergent it is.",
          "zh-CN":
            "控制生成结果的多样性和随机性。数值越小，越严谨；数值越大，越发散。",
        },
        max: 2,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: 4096,
        help: {
          en: "Specifies the upper limit on the length of generated results. If the generated results are truncated, you can increase this parameter.",
          "zh-CN": "指定生成结果长度的上限。如果生成结果截断，可以调大该参数。",
        },
        max: 8192,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        default: 1,
        help: {
          en: "Control the randomness of generated results. The smaller the value, the weaker the randomness; the larger the value, the stronger the randomness. Generally speaking, you can adjust one of the two parameters top_p and temperature.",
          "zh-CN":
            "控制生成结果的随机性。数值越小，随机性越弱；数值越大，随机性越强。一般而言，top_p 和 temperature 两个参数选择一个进行调整即可。",
        },
        max: 1,
        min: 0.01,
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: 0,
        help: {
          en: "A number between -2.0 and 2.0. If the value is positive, new tokens are penalized based on their frequency of occurrence in existing text, reducing the likelihood that the model will repeat the same content.",
          "zh-CN":
            "介于 -2.0 和 2.0 之间的数字。如果该值为正，那么新 token 会根据其在已有文本中的出现频率受到相应的惩罚，降低模型重复相同内容的可能性。",
        },
        max: 2,
        min: -2,
        name: "frequency_penalty",
        type: "float",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.2,
      output: 0.8,
    },
    properties: {
      contextSize: 163_840,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gemini-flash-1.5",
    },
    modelId: "google/gst",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: 8192,
        max: 8192,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        name: "response_format",
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.25,
      output: 0.75,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 8192,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gemini-pro-1.5",
    },
    modelId: "google/gemini-pro-1.5",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: 8192,
        max: 8192,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        name: "response_format",
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 2.5,
      output: 7.5,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 8192,
      mode: "chat",
    },
  },
  {
    deprecated: true,
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "gemini-2.5-flash-lite-preview-09-2025",
    },
    modelId: "google/gemini-2.5-flash-lite-preview-09-2025",
    modelType: "llm",
    parameterRules: [
      {
        default: 1,
        name: "temperature",
        type: "float",
      },
      {
        default: 0.95,
        name: "top_p",
        type: "float",
      },
      {
        default: 65_536,
        max: 65_536,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        default: "dynamic",
        help: {
          en: "Switch thinking mode.",
          "zh-CN": "切换思考模式。",
        },
        label: {
          en: "Thinking mode",
          "zh-CN": "思考模式",
        },
        name: "enable_thinking",
        options: ["dynamic", "manual"],
        type: "string",
      },
      {
        help: {
          en: "Reasoning budget, in tokens",
          "zh-CN": "思考预算，单位为 token",
        },
        label: {
          en: "Reasoning budget",
          "zh-CN": "思考预算",
        },
        max: 32_768,
        min: 128,
        name: "reasoning_budget",
        type: "int",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.1,
      output: 0.4,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 65_536,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "gpt-4-32k",
    },
    modelId: "openai/gpt-4-32k",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 512,
        max: 32_768,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "If specified, model will make a best effort to sample deterministically, such that repeated requests with the same seed and parameters should return the same result. Determinism is not guaranteed, and you should refer to the system_fingerprint response parameter to monitor changes in the backend.",
          "zh-CN":
            "如果指定，模型将尽最大努力进行确定性采样，使得重复的具有相同种子和参数的请求应该返回相同的结果。不能保证确定性，您应该参考 system_fingerprint 响应参数来监视变化。",
        },
        label: {
          en: "Seed",
          "zh-CN": "种子",
        },
        name: "seed",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 60,
      output: 120,
    },
    properties: {
      contextSize: 32_768,
      defaultMaxTokens: 512,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "gpt-4.1-mini",
    },
    modelId: "openai/gpt-4.1-mini",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 8192,
        max: 32_768,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.4,
      output: 1.6,
    },
    properties: {
      contextSize: 1_047_576,
      defaultMaxTokens: 8192,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "gpt-4.1-nano",
    },
    modelId: "openai/gpt-4.1-nano",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 8192,
        max: 32_768,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.1,
      output: 0.4,
    },
    properties: {
      contextSize: 1_047_576,
      defaultMaxTokens: 8192,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "gpt-4.1",
    },
    modelId: "openai/gpt-4.1",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 8192,
        max: 32_768,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 2,
      output: 8,
    },
    properties: {
      contextSize: 1_047_576,
      defaultMaxTokens: 8192,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "gpt-4o-2024-08-06",
      "zh-CN": "gpt-4o-2024-08-06",
    },
    modelId: "gpt-4o-2024-08-06",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 512,
        max: 16_384,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 2.5,
      output: 10,
    },
    properties: {
      contextSize: 128_000,
      defaultMaxTokens: 512,
      mode: "chat",
    },
  },
  {
    deprecated: true,
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "grok-3-beta",
    },
    modelId: "x-ai/grok-3-beta",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 3,
      output: 15,
    },
    properties: {
      contextSize: 131_072,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    deprecated: true,
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "grok-3-mini-beta",
    },
    modelId: "x-ai/grok-3-mini-beta",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["high", "medium", "low"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.3,
      output: 0.5,
    },
    properties: {
      contextSize: 131_072,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    deprecated: true,
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "grok-4-fast",
    },
    modelId: "x-ai/grok-4-fast",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to enable the default thinking mode",
          "zh-CN": "是否开启默认思考模式",
        },
        label: {
          en: "Enable thinking mode",
          "zh-CN": "开启思考模式",
        },
        name: "enable_thinking",
        type: "boolean",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["high", "medium", "low"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.2,
      output: 0.5,
    },
    properties: {
      contextSize: 2_000_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    deprecated: true,
    features: {
      reasoning: true,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "grok-4.1-fast",
    },
    modelId: "x-ai/grok-4.1-fast",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object", "json_schema"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to enable the default thinking mode",
          "zh-CN": "是否开启默认思考模式",
        },
        label: {
          en: "Enable thinking mode",
          "zh-CN": "开启思考模式",
        },
        name: "enable_thinking",
        type: "boolean",
      },
      {
        help: {
          en: "specifying the difficulty of the model's reasoning",
          "zh-CN": "指定模型推理的难度",
        },
        label: {
          en: "Reasoning Effort",
          "zh-CN": "推理程度",
        },
        name: "reasoning_effort",
        options: ["high", "medium", "low"],
        type: "string",
      },
      {
        default: true,
        help: {
          en: "Whether to hide the thought process.",
          "zh-CN": "是否隐藏思考过程。",
        },
        label: {
          en: "Hide the thought process",
          "zh-CN": "隐藏思考过程",
        },
        name: "exclude_reasoning_tokens",
        type: "boolean",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0,
      output: 0,
    },
    properties: {
      contextSize: 2_000_000,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "kimi-k2-0711",
      "zh-CN": "kimi-k2-0711",
    },
    modelId: "moonshotai/kimi-k2-0711",
    modelType: "llm",
    parameterRules: [
      {
        default: 0.7,
        max: 1,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        default: 1024,
        max: 128_000,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "CNY",
      input: 200,
      output: 200,
    },
    properties: {
      contextSize: 128_000,
      defaultMaxTokens: 1024,
      mode: "chat",
    },
  },
  {
    deprecated: true,
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "llama-3-8b-instruct",
    },
    modelId: "meta-llama/llama-3-8b-instruct",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: 512,
        max: 2048,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.07,
      output: 0.07,
    },
    properties: {
      contextSize: 8192,
      defaultMaxTokens: 512,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "llama-3.1-405b-instruct",
    },
    modelId: "meta-llama/llama-3.1-405b-instruct",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: 512,
        max: 131_072,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
    ],
    pricing: {
      currency: "USD",
      input: 2.7,
      output: 2.7,
    },
    properties: {
      contextSize: 131_072,
      defaultMaxTokens: 512,
      mode: "chat",
    },
  },
  {
    deprecated: true,
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: true,
    },
    label: {
      en: "llama-3.2-11b-vision-instruct",
      "zh-CN": "llama-3.2-11b-vision-instruct",
    },
    modelId: "meta-llama/llama-3.2-11b-vision-instruct",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "max_tokens",
        type: "int",
      },
      {
        default: "None",
        help: {
          en: "Context Length Exceeded Behavior",
          "zh-CN": "上下文长度超出行为",
        },
        label: {
          en: "Context Length Exceeded Behavior",
          "zh-CN": "上下文长度超出行为",
        },
        name: "context_length_exceeded_behavior",
        options: ["None", "truncate", "error"],
        type: "string",
      },
      {
        name: "response_format",
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.055,
      output: 0.055,
    },
    properties: {
      contextSize: 131_072,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: true,
    },
    label: {
      en: "llama-3.2-90b-vision-instruct",
      "zh-CN": "llama-3.2-90b-vision-instruct",
    },
    modelId: "meta-llama/llama-3.2-90b-vision-instruct",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "max_tokens",
        type: "int",
      },
      {
        default: "None",
        help: {
          en: "Context Length Exceeded Behavior",
          "zh-CN": "上下文长度超出行为",
        },
        label: {
          en: "Context Length Exceeded Behavior",
          "zh-CN": "上下文长度超出行为",
        },
        name: "context_length_exceeded_behavior",
        options: ["None", "truncate", "error"],
        type: "string",
      },
      {
        name: "response_format",
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.35,
      output: 0.4,
    },
    properties: {
      contextSize: 131_072,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    deprecated: true,
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: true,
    },
    label: {
      en: "MiMo-V2-Omni",
    },
    modelId: "xiaomi/mimo-v2-omni",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 4096,
        max: 65_536,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.4,
      output: 2,
    },
    properties: {
      contextSize: 262_144,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    deprecated: true,
    features: {
      reasoning: false,
      streamToolCall: true,
      toolCall: true,
      vision: false,
    },
    label: {
      en: "MiMo-V2-Pro",
    },
    modelId: "xiaomi/mimo-v2-pro",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 4096,
        max: 131_072,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "Response Format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 1,
      output: 3,
    },
    properties: {
      contextSize: 1_048_576,
      defaultMaxTokens: 4096,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "mistral-7b-instruct",
    },
    modelId: "mistralai/mistral-7b-instruct",
    modelType: "llm",
    parameterRules: [
      {
        default: 0.7,
        max: 1,
        min: 0,
        name: "temperature",
        type: "float",
      },
      {
        default: 1,
        max: 1,
        min: 0,
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        default: 1024,
        max: 2048,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.07,
      output: 0.07,
    },
    properties: {
      contextSize: 8000,
      defaultMaxTokens: 1024,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "o1-mini",
    },
    modelId: "openai/o1-mini",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 512,
        max: 65_536,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "response_format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 3,
      output: 12,
    },
    properties: {
      contextSize: 128_000,
      defaultMaxTokens: 512,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "o1-preview",
    },
    modelId: "openai/o1-preview",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "presence_penalty",
        type: "float",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
      {
        default: 512,
        max: 32_768,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        help: {
          en: "specifying the format that the model must output",
          "zh-CN": "指定模型必须输出的格式",
        },
        label: {
          en: "response_format",
          "zh-CN": "回复格式",
        },
        name: "response_format",
        options: ["text", "json_object"],
        type: "string",
      },
    ],
    pricing: {
      currency: "USD",
      input: 15,
      output: 60,
    },
    properties: {
      contextSize: 128_000,
      defaultMaxTokens: 512,
      mode: "chat",
    },
  },
  {
    features: {
      reasoning: false,
      streamToolCall: false,
      toolCall: false,
      vision: false,
    },
    label: {
      en: "qwen-2-72b-instruct",
    },
    modelId: "qwen/qwen-2-72b-instruct",
    modelType: "llm",
    parameterRules: [
      {
        name: "temperature",
        type: "float",
      },
      {
        default: 512,
        help: {
          en: "Specifies the upper limit on the length of generated results. If the generated results are truncated, you can increase this parameter.",
          "zh-CN": "指定生成结果长度的上限。如果生成结果截断，可以调大该参数。",
        },
        max: 4096,
        min: 1,
        name: "max_tokens",
        type: "int",
      },
      {
        name: "top_p",
        type: "float",
      },
      {
        help: {
          en: "Only sample from the top K options for each subsequent token.",
          "zh-CN": "仅从每个后续标记的前 K 个选项中采样。",
        },
        label: {
          en: "Top k",
          "zh-CN": "取样数量",
        },
        name: "top_k",
        type: "int",
      },
      {
        name: "frequency_penalty",
        type: "float",
      },
    ],
    pricing: {
      currency: "USD",
      input: 0.59,
      output: 0.79,
    },
    properties: {
      contextSize: 32_768,
      defaultMaxTokens: 512,
      mode: "chat",
    },
  },
];
