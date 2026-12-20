
# Forito ✨

Forito is a place where you can spit out your ideas ✍️


## Link

https://forito.vercel.app/


## Run Locally

Clone the project

```bash
  git clone https://github.com/NachoKai/forito.git
```

Go to the project directory

```bash
  cd forito
```

Install dependencies and start the app

```bash
  yarn install
```
```bash
  yarn start
```

Runs the app in the development mode.
Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

The page will reload if you make edits.
You will also see any lint errors in the console.
## Running Tests

To run tests, run the following command

```bash
  yarn test
```


## Environment Variables

To run this project, copy `.env.example` to `.env.development` and fill in the following environment variables

`REACT_APP_GOOGLE_CLIENT_ID`
`REACT_APP_ADMIN`
`NODE_ENV`
`REACT_APP_PROJECT_ID`
`REACT_APP_APP_ID`
`REACT_APP_STORAGE_BUCKET`
`REACT_APP_LOCATION_ID`
`REACT_APP_API_KEY`
`REACT_APP_AUTH_DOMAIN`
`REACT_APP_MESSAGING_SENDER_ID`
`REACT_APP_MEASUREMENT_ID`
`REACT_APP_SERVER_URL`
`REACT_APP_IMAGE_COLLECTION_NAME`


## Deployment

The app is deployed on [Vercel](https://forito.vercel.app/) and connected to this GitHub repository. The production branch is `main`: every push to `main` triggers a production build and deploy automatically, and pull requests get preview deployments.

Vercel configuration lives in `vercel.json` (build command `yarn build`, output directory `build`, SPA rewrites to `index.html`). The `REACT_APP_*` environment variables must also be configured in the Vercel project settings (Project → Settings → Environment Variables); they are not committed to the repository.


## Tech Stack

React, Zustand, ChakraUI, Firebase


## Feedback

If you have any feedback, please reach out to me at ignacio.caiafa@gmail.com


## Contributing

Contributions are always welcome! [Project Kanban Board](https://github.com/NachoKai/forito/projects/1)


## Authors

- [@NachoKai](https://www.github.com/NachoKai)


## 🚀 About Me

Hi, I'm Nacho! 👋 I'm a software developer from Argentina 🇦🇷


## License

[MIT](https://github.com/NachoKai/forito/blob/main/LICENSE)
