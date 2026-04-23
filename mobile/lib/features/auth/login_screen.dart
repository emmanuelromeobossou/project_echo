import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/auth_service.dart';
import '../../core/sync_service.dart';
import '../../l10n/app_localizations.dart';

enum _AuthStep { email, code }

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _emailController = TextEditingController();
  final _codeController = TextEditingController();
  final _emailFocus = FocusNode();
  final _codeFocus = FocusNode();

  _AuthStep _step = _AuthStep.email;
  bool _loading = false;
  String? _error;
  String? _info;
  int _ttlMinutes = 10;

  static final _emailRegex = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$');

  @override
  void dispose() {
    _emailController.dispose();
    _codeController.dispose();
    _emailFocus.dispose();
    _codeFocus.dispose();
    super.dispose();
  }

  String _localeCode() {
    return Localizations.localeOf(context).languageCode;
  }

  String _messageFor(AuthResult res, String fallbackKey) {
    final l10n = context.l10n;
    if (res.message != null && res.message!.isNotEmpty) return res.message!;
    if (res.error != null) {
      final localized = l10n.t('login.errors.${res.error}');
      if (localized != 'login.errors.${res.error}') return localized;
    }
    if (res.status == 0 || res.error == 'network_error') {
      return l10n.t('login.errors.network');
    }
    return l10n.t(fallbackKey);
  }

  Future<void> _requestCode({bool isResend = false}) async {
    final l10n = context.l10n;
    final email = _emailController.text.trim();
    if (!_emailRegex.hasMatch(email)) {
      setState(() {
        _error = l10n.t('login.errors.email_invalid');
        _info = null;
      });
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    final auth = ref.read(authServiceProvider);
    final res = await auth.requestCode(email: email, locale: _localeCode());
    if (!mounted) return;
    setState(() {
      _loading = false;
      if (!res.ok) {
        _error = _messageFor(res, 'login.errors.request_failed');
        _info = null;
      } else {
        _error = null;
        _ttlMinutes = res.ttlMinutes ?? 10;
        _step = _AuthStep.code;
        _codeController.clear();
        _info = isResend
            ? l10n.t('login.codeResent')
            : l10n.t('login.codeSent', {'email': email});
      }
    });
    if (res.ok) {
      Future.delayed(const Duration(milliseconds: 100), () {
        if (mounted) _codeFocus.requestFocus();
      });
    }
  }

  Future<void> _verifyCode() async {
    final l10n = context.l10n;
    final code = _codeController.text.trim();
    if (!RegExp(r'^\d{6}$').hasMatch(code)) {
      setState(() => _error = l10n.t('login.errors.code_format'));
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    final auth = ref.read(authServiceProvider);
    final res = await auth.verifyCode(
      email: _emailController.text.trim(),
      code: code,
      locale: _localeCode(),
    );
    if (!mounted) return;
    if (!res.ok) {
      setState(() {
        _loading = false;
        _error = _messageFor(res, 'login.errors.verify_failed');
      });
      return;
    }
    setState(() => _loading = false);
    final token = res.token;
    if (token != null && token.isNotEmpty) {
      ref.read(syncServiceProvider).start(token: token);
    }
    if (mounted) context.go('/');
  }

  void _backToEmail() {
    setState(() {
      _step = _AuthStep.email;
      _error = null;
      _info = null;
    });
    Future.delayed(const Duration(milliseconds: 100), () {
      if (mounted) _emailFocus.requestFocus();
    });
  }

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.t('login.title')),
        leading: _step == _AuthStep.code
            ? IconButton(
                icon: const Icon(Icons.arrow_back),
                onPressed: _loading ? null : _backToEmail,
              )
            : null,
      ),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: SingleChildScrollView(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const SizedBox(height: 16),
                Center(
                  child: Image.asset(
                    'assets/icons/echo-mark-128.png',
                    width: 64,
                    height: 64,
                  ),
                ),
                const SizedBox(height: 24),
                if (_step == _AuthStep.email) ..._buildEmailStep(l10n),
                if (_step == _AuthStep.code) ..._buildCodeStep(l10n),
              ],
            ),
          ),
        ),
      ),
    );
  }

  List<Widget> _buildEmailStep(AppLocalizations l10n) {
    return [
      Text(
        l10n.t('login.emailIntro'),
        style: Theme.of(context).textTheme.bodyLarge,
      ),
      const SizedBox(height: 16),
      TextField(
        controller: _emailController,
        focusNode: _emailFocus,
        autofocus: true,
        keyboardType: TextInputType.emailAddress,
        textInputAction: TextInputAction.send,
        autofillHints: const [AutofillHints.email],
        enabled: !_loading,
        onSubmitted: (_) => _requestCode(),
        decoration: InputDecoration(
          labelText: l10n.t('login.email'),
          hintText: l10n.t('login.emailHint'),
          border: const OutlineInputBorder(),
        ),
      ),
      if (_error != null) ...[
        const SizedBox(height: 12),
        _ErrorText(_error!),
      ],
      const SizedBox(height: 20),
      FilledButton(
        onPressed: _loading ? null : () => _requestCode(),
        style: FilledButton.styleFrom(
          padding: const EdgeInsets.symmetric(vertical: 16),
        ),
        child: _loading
            ? const SizedBox(
                width: 20,
                height: 20,
                child: CircularProgressIndicator(strokeWidth: 2),
              )
            : Text(l10n.t('login.sendCode')),
      ),
    ];
  }

  List<Widget> _buildCodeStep(AppLocalizations l10n) {
    return [
      Text(
        l10n.t('login.codeIntro', {'minutes': _ttlMinutes}),
        style: Theme.of(context).textTheme.bodyLarge,
      ),
      const SizedBox(height: 4),
      Text(
        _emailController.text.trim(),
        style: Theme.of(context).textTheme.titleMedium?.copyWith(
              fontWeight: FontWeight.w600,
            ),
      ),
      const SizedBox(height: 16),
      TextField(
        controller: _codeController,
        focusNode: _codeFocus,
        keyboardType: TextInputType.number,
        textInputAction: TextInputAction.done,
        textAlign: TextAlign.center,
        autofillHints: const [AutofillHints.oneTimeCode],
        enabled: !_loading,
        maxLength: 6,
        style: const TextStyle(
          fontSize: 28,
          letterSpacing: 8,
          fontFeatures: [FontFeature.tabularFigures()],
        ),
        inputFormatters: [
          FilteringTextInputFormatter.digitsOnly,
          LengthLimitingTextInputFormatter(6),
        ],
        onSubmitted: (_) => _verifyCode(),
        decoration: InputDecoration(
          counterText: '',
          hintText: '000000',
          border: const OutlineInputBorder(),
          labelText: l10n.t('login.code'),
        ),
      ),
      if (_info != null) ...[
        const SizedBox(height: 8),
        Text(
          _info!,
          style: Theme.of(context).textTheme.bodySmall,
        ),
      ],
      if (_error != null) ...[
        const SizedBox(height: 12),
        _ErrorText(_error!),
      ],
      const SizedBox(height: 20),
      FilledButton(
        onPressed: _loading ? null : _verifyCode,
        style: FilledButton.styleFrom(
          padding: const EdgeInsets.symmetric(vertical: 16),
        ),
        child: _loading
            ? const SizedBox(
                width: 20,
                height: 20,
                child: CircularProgressIndicator(strokeWidth: 2),
              )
            : Text(l10n.t('login.verify')),
      ),
      const SizedBox(height: 8),
      Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          TextButton(
            onPressed: _loading ? null : _backToEmail,
            child: Text(l10n.t('login.changeEmail')),
          ),
          TextButton(
            onPressed: _loading ? null : () => _requestCode(isResend: true),
            child: Text(l10n.t('login.resend')),
          ),
        ],
      ),
    ];
  }
}

class _ErrorText extends StatelessWidget {
  const _ErrorText(this.message);

  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.errorContainer,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        children: [
          Icon(
            Icons.error_outline,
            size: 20,
            color: Theme.of(context).colorScheme.onErrorContainer,
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              message,
              style: TextStyle(
                color: Theme.of(context).colorScheme.onErrorContainer,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
