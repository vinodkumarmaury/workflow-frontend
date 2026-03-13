# Client

This directory contains the client-side code for the application. It includes the following:

- **index.html**: The main HTML file for the client.
- **src/**: Contains the source code for the client, including React components, context, hooks, and pages.
- **public/**: Contains static assets like images and other public files.

## Project Overview

The client is built using **React** and **Vite**. It serves as the frontend of the application, providing a user-friendly interface for interacting with the backend services. Key features include:

- **Dynamic Routing**: Managed by React Router.
- **State Management**: Implemented using React Context and custom hooks.
- **Workflow Engine**: A state machine implemented in `workflowEngine.js` to handle complex workflows.
- **API Integration**: All HTTP calls are managed in `api.js`.

## Key Files and Directories

- **src/api.js**: Handles API calls.
- **src/workflowEngine.js**: Contains the workflow engine logic.
- **src/components/**: Contains reusable React components.
- **src/pages/**: Contains the main pages of the application.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the development server:

   ```bash
   npm run dev
   ```

3. Build for production:

   ```bash
   npm run build
   ```