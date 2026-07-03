const { FusesPlugin } = require("@electron-forge/plugin-fuses");
const { FuseV1Options, FuseVersion } = require("@electron/fuses");
const {
	AutoUnpackNativesPlugin,
} = require("@electron-forge/plugin-auto-unpack-natives");
const path = require("path");

module.exports = {
	packagerConfig: {
		asar: false,
		ignore: [
			"/vite.main.config.mjs",
			"/vite.preload.config.mjs",
			"/vite.renderer.config.mjs",
		],
	},
	rebuildConfig: {},
	makers: [
		{
			name: "@electron-forge/maker-squirrel",
			config: {
				name: "STK_Mpesa"
			},
		},
		{
			name: "@electron-forge/maker-zip",
			platforms: ["win32", "darwin"],
		},
		{
			name: "@electron-forge/maker-deb",
			config: {},
		},
		{
			name: "@electron-forge/maker-rpm",
			config: {},
		},
	],
	plugins: [
		{
			name: "@electron-forge/plugin-vite",
			config: {
				build: [
					{
						entry: "src/main.js",
						config: "vite.main.config.mjs",
						target: "main",
					},
					{
						entry: "src/preload.js",
						config: "vite.preload.config.mjs",
						target: "preload",
					},
				],
				renderer: [
					{
						name: "main_window",
						config: "vite.renderer.config.mjs",
					},
				],
			},
		},

		// Fuses are used to enable/disable various Electron functionality
		// at package time, before code signing the application
		new FusesPlugin({
			version: FuseVersion.V1,
			[FuseV1Options.RunAsNode]: false,
			[FuseV1Options.EnableCookieEncryption]: true,
			[FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
			[FuseV1Options.EnableNodeCliInspectArguments]: false,
			[FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
			[FuseV1Options.OnlyLoadAppFromAsar]: false,
		}),
	],
};
