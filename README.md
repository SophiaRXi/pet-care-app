# Pet Care App 🐾

A cross-platform pet care app (iOS, Android, web) built with Expo and React Native. Helps you feed pets responsibly, track nutrition, manage care reminders, and budget for pet costs.

## Features

- **Dashboard** – Overview of your pets with daily calorie progress
- **Feeding & Nutrition** – How much to feed, calorie tracking, brand ratings (recommended / caution / avoid)
- **Excess treats warning** – Surfaces unaccounted treats that can lead to overfeeding
- **Brand suggestions** – Food and treat brands with ratings and notes
- **Bowl size estimation** – Optional serving estimates based on bowl size
- **Care reminders** – Brushing and bathing schedules
- **Weekly budget** – Cost estimates for food, treats, and care supplies

## Data

Mock data lives in `data/mock.ts`. Replace with real data from Supabase or your API when your friend provides feeding amounts, brand info, and calorie data.

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
