<p align="center">
<img src="./assets/images/logo_full.svg" alt="Seerr" style="margin: 20px 0;">
</p>

# Seerr Mobile App

**Seerr** is a free and open source software application for managing requests for your media library. It integrates with the media server of your choice: [Jellyfin](https://jellyfin.org), [Plex](https://plex.tv), and [Emby](https://emby.media/). In addition, it integrates with your existing services, such as **[Sonarr](https://sonarr.tv/)**, **[Radarr](https://radarr.video/)**.

<p align="center">
  <a href="https://play.google.com/store/apps/details?id=dev.seerr.mobileapp">
    <img src="https://play.google.com/intl/en_us/badges/images/generic/en_badge_web_generic.png" alt="Get it on Google Play" height="80">
  </a>
  <a href="https://apps.obtainium.imranr.dev/redirect?r=obtainium://add/https://github.com/seerr-team/mobile-app">
    <img src="https://github.com/ImranR98/Obtainium/blob/main/assets/graphics/badge_obtainium.png?raw=true" alt="Get it on Obtainium" height="80">
  </a>
  <a href="https://github.com/seerr-team/mobile-app/releases">
    <img src="https://i.postimg.cc/kXfbyWjL/get-it-on-github.png" alt="Get it on GitHub" height="80">
  </a>
</p>

This project contains the source code of the Seerr mobile app. This app is built using React Native and Expo, and is mostly a port of the original Seerr web app to create a more user-friendly experience on mobile and TV devices.

> ⚠️ **Early Development Notice**
>
> This app is still in early development and may contain bugs or missing features.
>
> Feel free to report any issues you may encounter!

The app is not yet available on the app stores, but you can run it on your devices by installing the builds available in the [Releases](https://github.com/seerr-team/mobile-app/releases).

The process of publishing on the app stores is currently being worked on, and it will be available in the near future.

## Current Features

The complete list of features is available in the main [Seerr repository](https://github.com/seerr-team/seerr?tab=readme-ov-file#current-features).
The mobile app offers almost all the features of the web app, with some additional features and improvements:

- [x] i18n support
- [x] More settings in advanced request modal
- [x] TV shows seasons details
- [x] Add movie collections
- [x] Jellyfin Quick Connect
- [x] Support for Plex
- [x] Support for iOS
- [x] Support for TV devices
- [ ] Filters in discover pages
- [ ] Block media from the app

## Preview

<table>
  <tr>
    <th width="33%">Select Server</th>
    <th width="33%">Login</th>
    <th width="33%">Homepage</th>
  </tr>
  <tr>
    <td><img src="./screenshots/server-url.png" alt="Select Server"></td>
    <td><img src="./screenshots/login.png" alt="Login"></td>
    <td><img src="./screenshots/homepage.png" alt="Homepage"></td>
  </tr>
</table>
<table>
  <tr>
    <th width="33%">Movie Details</th>
    <th width="33%">Search</th>
    <th width="33%">Request Modal</th>
  </tr>
  <tr>
    <td><img src="./screenshots/movie-details.png" alt="Movie Details"></td>
    <td><img src="./screenshots/search.png" alt="Search"></td>
    <td><img src="./screenshots/request-modal.png" alt="Request Modal"></td>
  </tr>
</table>

### Also available for iOS and TV devices!

<table>
  <tr>
    <th width="25%">Seerr for iOS</th>
    <th width="75%">Seerr for TV</th>
  </tr>
  <tr>
    <td><img src="./screenshots/ios.png" alt="iOS app"></td>
    <td><img src="./screenshots/android-tv.png" alt="TV app"></td>
  </tr>
</table>

## Contributing

1. Install dependencies

   ```bash
   npm install
   ```

2. Prebuild the project

   ```bash
   # For Android phones and Android TV (single universal build)
   npm run prebuild:android
   # For iPhone and iPad
   npm run prebuild:ios
   # For Apple TV
   npm run prebuild:ios:tv
   ```

3. Start the development server

   ```bash
   # For Android phones and Android TV
   npm run android
   # For iPhone and iPad
   npm run ios
   # For Apple TV
   npm run ios:tv
   ```

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
