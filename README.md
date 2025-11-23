# Michael Duffy coding challenge

## Overview of approach

I built a Nuxt application to quickly create a prototype with both frontend and server logic in one repository and to simplify deployment (for example, to Vercel).

Development was iterative: scaffold the project, integrate the ClinicalTrials API, use those API learnings to inform the LLM analysis, and present results in the UI. The prototype focuses on functionality; there is room to improve error handling, polish the UI, and strengthen production readiness.

### Special focus areas

- Prompting LLM, choosing model
  - I explored several providers and models to select a practical option for this prototype, balancing functionality and cost.
  - I had no prior experience prompting an LLM in this fashion. I suspect the prompt engineering could be improved, but I'm proud of the learning done to get this working.
- Calling ClinicalTrials API
  - It took a fair amount of time and effort to understand the interface and data structure to design useful filters and queries.
  - Additional domain expertise and time to better grasp the data set would improve precision and usefulness of the filtering.
- UX
  - Created a basic, usable interface. I wish I had time to apply more polish and styling.
  - Chose a set of fields that seemed useful to give the user a quick overview of each clinical trial. To enable users to learn more about specific trials, I chose to utilize the ClinicalTrials `/studies/{nctId}` API to download a CSV of the full results. That approach was to avoid developing intricate UI components due to time constraints, and because CSV is a format that common tools (e.g. Excel) can easily display.

## Link to deployed demo

https://duffy-deep-scribe-challenge.vercel.app/

## How to run locally

### Prerequisites

- Node.js 24.x (older versions may work)
- npm

### Install dependencies

```
npm install
```

### Configure OpenAI API key

- Copy `.env.local.example` to create a `.env.local` file.
- Set `OPENAI_API_KEY` to your key value.

### Run development server

Start the development server on `http://localhost:3000`:

```
npm run dev
```

## Assumptions made

I made many assumptions about what data was relevant when extracting information via LLM, filtering clinical trials, and presenting to users. For example, the problem statement was about "connecting patients with relevant clinical trials", so I assumed trials that are completed or not recruiting are not relevant. These decisions were influenced by limited domain knowledge and time constraints. For a production release, I would consult a subject-matter expert to refine these choices.

This prototype assumes it is acceptable to send the full transcript to an LLM. For production use involving protected health information, enforce HIPAA compliance by using a compliant vendor, redacting sensitive data, or self-hosting a model.
