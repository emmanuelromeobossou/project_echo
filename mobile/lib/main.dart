import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:hive_flutter/hive_flutter.dart';

import 'core/auth_service.dart';
import 'core/background_service.dart';
import 'core/encryption_service.dart';
import 'core/share_intent_service.dart';
import 'core/sync_service.dart';
import 'l10n/app_localizations.dart';
import 'l10n/locale_provider.dart';
import 'router/app_router.dart';
import 'theme/app_theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  await Hive.initFlutter();
  await Hive.openBox('clipboard_history');
  await Hive.openBox('settings');

  final encryption = EncryptionService();
  await encryption.init();

  // Create the native-channel bridge BEFORE runApp so the MethodChannel
  // handler is installed by the time a cold-started widget tap dispatches
  // `share:text`. Otherwise the first widget-triggered launch could race the
  // first frame and drop the message.
  final background = BackgroundService();

  // If a token was persisted from a previous session, read it now so the app
  // can boot straight into the synchronised state (mirrors desktop's
  // startSync-on-ready behaviour).
  final auth = AuthService();
  final existingToken = await auth.readToken();

  // Derive the shared per-user AES key before the UI renders so any stored
  // history items are already decryptable on first paint. Without this the
  // EncryptionService would be using its device-local random fallback and
  // everything encrypted by peers would show as "(chiffré)".
  if (existingToken != null && existingToken.isNotEmpty) {
    encryption.setActiveToken(existingToken);
  }

  runApp(
    ProviderScope(
      overrides: [
        encryptionServiceProvider.overrideWithValue(encryption),
        authServiceProvider.overrideWithValue(auth),
        backgroundServiceProvider.overrideWithValue(background),
      ],
      child: EchoApp(initialToken: existingToken),
    ),
  );
}

class EchoApp extends ConsumerStatefulWidget {
  const EchoApp({super.key, this.initialToken});
  final String? initialToken;

  @override
  ConsumerState<EchoApp> createState() => _EchoAppState();
}

class _EchoAppState extends ConsumerState<EchoApp> with WidgetsBindingObserver {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    final token = widget.initialToken;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (token != null && token.isNotEmpty) {
        ref.read(syncServiceProvider).start(token: token);
      }
      // Wire the home-screen widget "share clipboard" dispatch regardless of
      // login state — the handler routes straight to syncService.shareText,
      // which no-ops cleanly if the socket isn't up yet (item still lands in
      // local history).
      ref.read(backgroundServiceProvider).setSharedTextHandler(
            (text) => ref.read(syncServiceProvider).shareText(text),
          );
      // Wire up the ACTION_SEND share handler (text + image). Cold-start
      // shares can arrive before sync is up; syncService.shareText/shareImage
      // tolerate that and still persist locally.
      ref.read(shareIntentServiceProvider).init();
    });
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    debugPrint('[lifecycle] $state');
    // iOS/Android silently tear down network connections when the app is
    // backgrounded; socket.io's auto-reconnect only fires after an observed
    // disconnect so the socket can appear "still connected" but be dead. On
    // resume, nudge sync back up with the current token if we have one.
    if (state == AppLifecycleState.resumed) {
      ref.read(authServiceProvider).readToken().then((token) {
        if (token != null && token.isNotEmpty) {
          debugPrint('[lifecycle] resuming sync with force restart');
          ref.read(syncServiceProvider).start(token: token, force: true);
        }
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final router = ref.watch(appRouterProvider);
    final locale = ref.watch(localeControllerProvider);
    return MaterialApp.router(
      title: 'Echo',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      darkTheme: AppTheme.dark,
      themeMode: ThemeMode.system,
      locale: locale,
      supportedLocales: AppLocalizations.supportedLocales,
      localizationsDelegates: const [
        AppLocalizations.delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      routerConfig: router,
    );
  }
}
