# Patent Claim Scope Analyzer (OpenEnv)

This environment simulates the real-world task of a patent attorney or analyst evaluating the scope of patent claims. It provides a structured interface for AI agents to interact with patent documents, extract limitations, and perform infringement analyses.

## Environment Description

The **Patent Claim Scope Analyzer** is designed to test an agent's ability to:
1.  **Parse and Structure Claims**: Distinguish between independent and dependent claims.
2.  **Identify Limitations**: Extract specific technical requirements that define the claim's scope.
3.  **Perform Infringement Analysis**: Compare a product description against a claim's limitations to determine potential infringement.

## Action Space

The agent interacts with the environment using the following actions:

- `identify_claims`: Returns the count and types of claims found in the current document.
- `extract_limitations`: Provides a list of technical limitations for a specific claim.
- `analyze_infringement`: Submits a formal analysis of whether a product infringes a specific claim.

## Observation Space

The observation includes:
- `document_text`: The full text of the patent claims being analyzed.
- `current_task`: A description of the specific goal for the current episode.
- `analysis_history`: A log of previous actions and their results.
- `metadata`: Contextual information like patent number or filing date.

## Tasks

### 1. Easy: Claim Identification
- **Objective**: Count the number of independent claims in a simple patent snippet.
- **Difficulty**: Easy.
- **Success Criteria**: Correct identification of independent vs. dependent claims.

### 2. Medium: Limitation Extraction
- **Objective**: Identify all technical limitations in a specific independent claim.
- **Difficulty**: Medium.
- **Success Criteria**: Matching the extracted limitations against a ground-truth set of essential elements.

### 3. Hard: Infringement Assessment
- **Objective**: Given a complex claim and a product description, determine if the product infringes and provide a detailed "All Elements Rule" analysis.
- **Difficulty**: Hard.
- **Success Criteria**: Correct infringement conclusion and identification of which elements are (or are not) present in the product.

## Setup and Usage

1.  **Install Dependencies**:
    ```bash
    npm install
    ```
2.  **Run the Environment**:
    ```bash
    npm run dev
    ```
3.  **Validate with OpenEnv**:
    ```bash
    openenv validate
    ```

## Baseline Scores

| Task | Model | Score |
| :--- | :--- | :--- |
| Easy | Gemini 1.5 Flash | 1.0 |
| Medium | Gemini 1.5 Flash | 0.85 |
| Hard | Gemini 1.5 Flash | 0.65 |
