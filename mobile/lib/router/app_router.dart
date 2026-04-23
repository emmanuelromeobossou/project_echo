import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../core/auth_service.dart';
import '../features/auth/login_screen.dart';
import '../features/clipboard/history_screen.dart';
import '../features/clipboard/item_detail_screen.dart';
import '../features/devices/devices_screen.dart';
import '../features/onboarding/onboarding_screen.dart';
import '../features/settings/settings_screen.dart';

final appRouterProvider = Provider<GoRouter>((ref) {
  final auth = ref.watch(authServiceProvider);
  return GoRouter(
    initialLocation: '/onboarding',
    redirect: (context, state) async {
      final token = await auth.readToken();
      final loggedIn = token != null && token.isNotEmpty;
      final atAuthFlow = state.matchedLocation == '/onboarding' ||
          state.matchedLocation == '/login';
      if (loggedIn && atAuthFlow) return '/';
      return null;
    },
    routes: [
      GoRoute(path: '/onboarding', builder: (_, __) => const OnboardingScreen()),
      GoRoute(path: '/login', builder: (_, __) => const LoginScreen()),
      GoRoute(path: '/', builder: (_, __) => const HistoryScreen()),
      GoRoute(
        path: '/item/:id',
        builder: (_, state) => ItemDetailScreen(id: state.pathParameters['id']!),
      ),
      GoRoute(path: '/devices', builder: (_, __) => const DevicesScreen()),
      GoRoute(path: '/settings', builder: (_, __) => const SettingsScreen()),
    ],
  );
});
