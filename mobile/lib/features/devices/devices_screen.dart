import 'package:flutter/material.dart';

class DevicesScreen extends StatelessWidget {
  const DevicesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Appareils')),
      body: ListView(
        children: const [
          ListTile(
            leading: Icon(Icons.laptop_mac),
            title: Text('MacBook Pro'),
            subtitle: Text('Actif — il y a 2 min'),
            trailing: Icon(Icons.circle, color: Colors.green, size: 12),
          ),
          ListTile(
            leading: Icon(Icons.phone_iphone),
            title: Text('iPhone 14 Pro'),
            subtitle: Text('Connecté'),
            trailing: Icon(Icons.circle, color: Colors.green, size: 12),
          ),
          ListTile(
            leading: Icon(Icons.desktop_windows),
            title: Text('Windows Desktop'),
            subtitle: Text('Hors ligne'),
            trailing: Icon(Icons.circle, color: Colors.grey, size: 12),
          ),
        ],
      ),
    );
  }
}
