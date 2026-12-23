# NOVA Android update signing

NOVA's Android application ID is fixed at `com.novasocial.app`. The release workflow sets a monotonically increasing Android version code and signs every release with the same private keystore.

## One-time GitHub setup

In the GitHub repository, open **Settings → Secrets and variables → Actions → New repository secret**. Add the four secrets listed in the private setup file delivered to the project owner:

- `NOVA_ANDROID_KEYSTORE_BASE64`
- `NOVA_ANDROID_KEYSTORE_PASSWORD`
- `NOVA_ANDROID_KEY_ALIAS`
- `NOVA_ANDROID_KEY_PASSWORD`

Never commit the keystore or its passwords to the repository. Keep a second offline backup of the keystore and passwords. Losing the signing key prevents future Android updates for installs signed with it.

## One-time migration

The older debug APKs were signed by GitHub-hosted runners using temporary debug keys. Those private keys are not available to reuse. Therefore, the first APK signed with the new persistent release key may require one final uninstall of the old debug-signed app before installing the new one. After that migration, future APKs signed with this same key and a higher version code should update in place and preserve app data.

## Release workflow

The workflow produces `nova-social-release-apk` from `release/nova-v1-hardening`. It must not be merged into the public release until the contacts plugin build, Android installation/update test, app navigation, and core feature tests pass.
