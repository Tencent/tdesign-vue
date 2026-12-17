import {
  defineComponent, computed, getCurrentInstance, ref,
} from '@vue/composition-api';
import { isString } from 'lodash-es';
import type { VNode } from 'vue';
import TLoading from '../loading';
import props from './props';
import { LOAD_MORE, LOADING } from './const';
import { useConfig, usePrefixClass, useCommonClassName } from '../hooks/useConfig';
import useListVirtualScroll from './hooks/useListVirtualScroll';
import { renderTNodeJSX } from '../utils/render-tnode';
import getListItems from './hooks/useListItem';
import type { TdListProps } from './type';

export default defineComponent({
  name: 'TList',
  props,
  setup(props: TdListProps, { emit }) {
    const listRef = ref();

    const { globalConfig } = useConfig('list');
    const componentName = usePrefixClass('list');
    const { SIZE } = useCommonClassName();
    const { proxy } = getCurrentInstance();
    // Keep scroll metadata separate from the slot nodes, which Vue replaces on updates.
    const virtualRows = ref(getListItems(proxy.$slots.default).map((_, index) => ({ index })));

    const syncVirtualRows = (items: VNode[]) => {
      if (virtualRows.value.length !== items.length) {
        virtualRows.value = items.map((_, index) => ({ index }));
      }
    };
    const listClass = computed(() => [
      `${componentName.value}`,
      SIZE.value[props.size],
      {
        [`${componentName.value}--split`]: props.split,
        [`${componentName.value}--stripe`]: props.stripe,
        [`${componentName.value}--vertical-action`]: props.layout === 'vertical',
      },
    ]);

    const loadingClass = computed(() => isString(props.asyncLoading) && ['loading', 'load-more'].includes(props.asyncLoading)
      ? `${componentName.value}__load ${componentName.value}__load--${props.asyncLoading}`
      : `${componentName.value}__load`);

    const {
      virtualConfig, cursorStyle, listStyle, isVirtualScroll, onInnerVirtualScroll,
    } = useListVirtualScroll(
      props.scroll,
      listRef,
      virtualRows,
    );
    const handleScroll = (e: WheelEvent) => {
      const listElement = e.target as HTMLElement;
      const { scrollTop, scrollHeight, clientHeight } = listElement;
      if (isVirtualScroll.value) onInnerVirtualScroll(e);
      const scrollParams = {
        e,
        scrollTop,
        scrollBottom: scrollHeight - clientHeight - scrollTop,
      };
      emit('scroll', scrollParams);

      props.onScroll?.(scrollParams);
    };

    const handleLoadMore = (e: MouseEvent) => {
      if (isString(props.asyncLoading) && props.asyncLoading !== LOAD_MORE) return;
      emit('load-more', { e });
      props.onLoadMore?.({ e });
    };

    return {
      componentName,
      listClass,
      loadingClass,
      handleScroll,
      handleLoadMore,
      listRef,
      globalConfig,
      virtualConfig,
      cursorStyle,
      listStyle,
      isVirtualScroll,
      syncVirtualRows,
    };
  },

  render() {
    const defaultContent = renderTNodeJSX(this, 'default');
    const listItems = this.scroll?.type === 'virtual' ? getListItems(defaultContent || []) : [];
    if (this.scroll?.type === 'virtual') this.syncVirtualRows(listItems);

    const {
      isVirtualScroll, cursorStyle, listStyle, componentName, globalConfig, virtualConfig,
    } = this;

    const propsHeaderContent = renderTNodeJSX(this, 'header');
    const propsFooterContent = renderTNodeJSX(this, 'footer');
    const renderLoading = () => {
      if (this.asyncLoading && isString(this.asyncLoading)) {
        if (this.asyncLoading === LOADING) {
          return (
            <div>
              <TLoading />
              <span>{globalConfig.loadingText}</span>
            </div>
          );
        }
        if (this.asyncLoading === LOAD_MORE) {
          return <span>{globalConfig.loadingMoreText}</span>;
        }
      }
      return renderTNodeJSX(this, 'asyncLoading');
    };

    return (
      <div
        class={this.listClass}
        onScroll={this.handleScroll}
        ref="listRef"
        style={isVirtualScroll ? 'position:relative' : undefined}
      >
        {propsHeaderContent ? <div class={`${componentName}__header`}>{propsHeaderContent}</div> : null}
        {isVirtualScroll ? (
          <div>
            <div style={cursorStyle}></div>
            <ul class={`${componentName}__inner`} style={listStyle}>
              {virtualConfig.visibleData.value.map(({ index }) => listItems[index])}
            </ul>
          </div>
        ) : (
          <ul class={`${componentName}__inner`}>{defaultContent}</ul>
        )}
        {propsFooterContent ? <div class={`${componentName}__footer`}>{propsFooterContent}</div> : null}
        <div class={this.loadingClass} onClick={this.handleLoadMore}>
          {renderLoading()}
        </div>
      </div>
    );
  },
});
