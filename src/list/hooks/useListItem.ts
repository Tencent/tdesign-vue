import { VNode } from 'vue';
import { getVNodeComponentName, getVueComponentName } from '../../utils/helper';
import ListItem from '../list-item';

export default function getListItems(nodes: VNode[] = []) {
  const componentName = getVueComponentName(ListItem);
  return nodes.filter((node) => getVNodeComponentName(node) === componentName);
}
