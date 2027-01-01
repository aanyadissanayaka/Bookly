import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';

// ══════════ 01. APPLICATION ENTRY / Flutter app එක ආරම්භ කිරීම ══════════
void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const BooklyMobile());
}

class BooklyMobile extends StatelessWidget {
  const BooklyMobile({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Bookly',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF7656A8)),
        useMaterial3: true,
        scaffoldBackgroundColor: const Color(0xFFF8F6FC),
      ),
      home: const ReadingSpace(),
    );
  }
}

// ══════════ 02. MOBILE COMPANION / එකම backend එකේ responsive UI ══════════
// මෙය original native Flutter screens වලට replacement එකක් නොවේ.
// Bookly 2.0 web UI එක Android WebView එක තුළ පෙන්වන companion එකකි.
// Android emulator එකේ 10.0.2.2 කියන්නේ host PC එක.
class ReadingSpace extends StatefulWidget {
  const ReadingSpace({super.key});

  @override
  State<ReadingSpace> createState() => _ReadingSpaceState();
}

class _ReadingSpaceState extends State<ReadingSpace> {
  static const serverUrl = String.fromEnvironment(
    'BOOKLY_URL',
    defaultValue: 'http://10.0.2.2:4173',
  );
  late final Uri _uri;
  late final WebViewController _controller;
  bool _loading = true;
  String? _error;

  // ══════════ 03. WEBVIEW CONFIGURATION / loading සහ error handling ══════════
  @override
  void initState() {
    super.initState();
    _uri = Uri.parse(serverUrl);
    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(const Color(0xFFF8F6FC))
      ..setNavigationDelegate(NavigationDelegate(
        onNavigationRequest: (request) {
          final target = Uri.tryParse(request.url);
          // Trusted Bookly server එකට පමණක් navigation allow කරනවා.
          return target != null &&
                  target.scheme == _uri.scheme &&
                  target.host == _uri.host &&
                  target.port == _uri.port
              ? NavigationDecision.navigate
              : NavigationDecision.prevent;
        },
        onPageStarted: (_) {
          if (mounted) {
            setState(() {
              _loading = true;
              _error = null;
            });
          }
        },
        onPageFinished: (_) {
          if (mounted) setState(() => _loading = false);
        },
        onWebResourceError: (error) {
          if (error.isForMainFrame == true && mounted) {
            setState(() {
              _loading = false;
              _error = 'Could not connect to Bookly. Start the backend on '
                  'your computer and try again.\n\n${error.description}';
            });
          }
        },
      ))
      ..loadRequest(_uri);
  }

  // ══════════ 04. RESPONSIVE SHELL / Accessible retry and status ══════════
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Stack(
          children: [
            WebViewWidget(controller: _controller),
            if (_loading) const LinearProgressIndicator(),
            if (_error != null)
              ColoredBox(
                color: Theme.of(context).scaffoldBackgroundColor,
                child: Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.auto_stories, size: 58),
                        const SizedBox(height: 20),
                        Text(_error!, textAlign: TextAlign.center),
                        const SizedBox(height: 24),
                        FilledButton.icon(
                          onPressed: () => _controller.loadRequest(_uri),
                          icon: const Icon(Icons.refresh),
                          label: const Text('Try again'),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
