import './styles/main.css';
import { AppController } from './ui/appController';

const root = document.getElementById('app');
if (root) {
  new AppController(root);
}
