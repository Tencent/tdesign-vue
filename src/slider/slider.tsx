import Vue, { VNode } from 'vue';

import { formatPrecision } from '../_common/js/slider/utils';
import { getClassPrefixMixins } from '../config-provider/config-receiver';
import InputNumber from '../input-number/index';
import { emitEvent } from '../utils/event';
import mixins from '../utils/mixins';
import props from './props';
import TSliderButton from './slider-button';
import TSliderMark from './slider-mark';

import type { ClassName, TNode } from '../common';
import type { SliderValue, TdSliderProps } from './type';

const classPrefixMixins = getClassPrefixMixins('slider');

export interface MarkItem {
  point: number;
  position: number;
  mark: string | number | TNode<{ value: number }>;
}

type RangeDrag = {
  pointerId: number;
  start: number;
  size: number;
  low: number;
  high: number;
  offset: number;
};

interface SliderButtonType extends Vue {
  setPosition: (param: number) => {};
}

export default mixins(classPrefixMixins).extend({
  name: 'TSlider',
  model: {
    prop: 'value',
    event: 'change',
  },
  props: {
    ...props,
  },
  components: {
    TSliderMark,
    TInputNumber: InputNumber,
  },
  provide(): { slider: any } {
    return {
      slider: this,
    };
  },
  data() {
    return {
      firstValue: 0,
      secondValue: 0,
      prevValue: 0,
      dragging: false,
      rangeDrag: null as RangeDrag,
      suppressTrackClick: false,
      sliderSize: 1,
      inputDecimalPlaces: 0,
      inputFormat: null,
      inputPlaceholder: '',
      inputTheme: 'column',
      showSteps: false,
      // 表单控制禁用态时的变量
      formDisabled: undefined,
    };
  },
  computed: {
    tDisabled(): boolean {
      return this.formDisabled || this.disabled;
    },
    canDragRange(): boolean {
      return this.range && this.rangeDraggable && !this.tDisabled;
    },
    containerClass(): ClassName {
      return [`${this.componentName}__container`, { 'is-vertical': this.vertical }];
    },
    sliderClass(): ClassName {
      return [
        `${this.componentName}`,
        {
          'is-vertical': this.vertical,
          [`${this.componentName}--with-input`]: this.inputNumberProps,
          [`${this.componentName}--vertical`]: this.vertical,
          [`${this.classPrefix}-is-disabled`]: this.tDisabled,
        },
      ];
    },
    sliderRailClass(): ClassName {
      return [
        `${this.componentName}__rail`,
        { 'show-input': this.inputNumberProps, [`${this.classPrefix}-is-disabled`]: this.tDisabled },
      ];
    },
    sliderNumberClass(): ClassName {
      return [
        `${this.componentName}__input`,
        {
          'is-vertical': this.vertical,
        },
      ];
    },
    vertical(): boolean {
      return this.layout === 'vertical';
    },
    // 差值范围
    rangeDiff(): number {
      return this.max - this.min;
    },
    steps(): number[] {
      const {
        min, max, rangeDiff, step,
      } = this;
      if (!this.showSteps || min > max) return [];
      if (this.step === 0) {
        console.warn('[Element Warn][Slider]step should not be 0.');
        return [];
      }
      const stepCount = rangeDiff / step;
      const stepWidth = (100 * step) / rangeDiff;
      const result = [];
      for (let i = 1; i < stepCount; i++) {
        result.push(i * stepWidth);
      }
      if (this.range) {
        return result.filter(
          (step) => step < (100 * (this.minValue - min)) / rangeDiff || step > (100 * (this.maxValue - min)) / rangeDiff,
        );
      }
      return result.filter((step) => step > (100 * (this.firstValue - min)) / rangeDiff);
    },
    markList(): Array<MarkItem> {
      if (!this.marks) {
        return [];
      }
      const legalMarks: Array<MarkItem> = [];
      Object.keys(this.marks)
        .map(parseFloat)
        .sort((a, b) => a - b)
        .filter((point) => point <= this.max && point >= this.min)
        .forEach((point) => {
          const item: MarkItem = {
            point,
            position: ((point - this.min) * 100) / this.rangeDiff,
            mark: this.marks[point],
          };
          legalMarks.push(item);
        });
      return legalMarks;
    },
    minValue(): number {
      return Math.min(this.firstValue, this.secondValue);
    },
    maxValue(): number {
      return Math.max(this.firstValue, this.secondValue);
    },
    barSize(): string {
      const diff = this.range ? this.maxValue - this.minValue : this.prevValue - this.min;
      return `${(100 * diff) / this.rangeDiff}%`;
    },
    barStart(): string {
      return this.range ? `${(100 * (this.minValue - this.min)) / this.rangeDiff}%` : '0%';
    },
    precision(): number {
      const precisions = [this.min, this.max, this.step].map((item) => {
        const decimalArr = `${item}`.split('.');
        return decimalArr[1] ? decimalArr[1].length : 0;
      });
      return Math.max.apply(null, precisions);
    },
    runwayStyle(): object {
      return this.vertical ? { height: '100%' } : {};
    },
    barStyle(): object {
      return this.vertical
        ? {
          height: this.barSize,
          bottom: this.barStart,
        }
        : {
          width: this.barSize,
          left: this.barStart,
        };
    },
    calcInputNumberProps(): object {
      const defaultInputNumberProps = {
        placeholder: '',
        theme: 'column',
      };
      if (typeof this.inputNumberProps === 'object') {
        return {
          ...defaultInputNumberProps,
          ...this.inputNumberProps,
        };
      }
      return defaultInputNumberProps;
    },
  },
  watch: {
    canDragRange(enabled: boolean) {
      if (!enabled) this.rangeDrag = null;
    },
    value(newVal: SliderValue) {
      if (this.dragging === true) return;
      if (Array.isArray(newVal) && this.range) {
        this.firstValue = formatPrecision(newVal[0], this.precision);
        this.secondValue = formatPrecision(newVal[1], this.precision);
      } else {
        this.prevValue = formatPrecision(newVal as number, this.precision);
      }
    },
    dragging(newVal: boolean) {
      if (newVal === false) {
        this.init();
      }
    },
  },
  mounted() {
    this.init();
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.resetSize);
  },
  methods: {
    // 初始化传入的value
    init(): void {
      let valuetext: string | number;

      const { min, max, value } = this;
      if (this.range) {
        if (Array.isArray(value)) {
          this.firstValue = formatPrecision(Math.max(min || 0, value[0] ?? 0), this.precision);
          this.secondValue = formatPrecision(Math.min(max || 100, value[1] ?? 0), this.precision);
        } else {
          this.firstValue = formatPrecision(min || 0, this.precision);
          this.secondValue = formatPrecision(max || 100, this.precision);
        }
        valuetext = `${this.firstValue}-${this.secondValue}`;
      } else {
        if (typeof this.value !== 'number') {
          this.prevValue = formatPrecision(min, this.precision);
        } else {
          this.prevValue = formatPrecision(Math.min(max, Math.max(min, value as number)), this.precision);
        }
        valuetext = String(this.prevValue);
      }
      this.$el.setAttribute('aria-valuetext', valuetext);
      this.resetSize();
      window.addEventListener('resize', this.resetSize);
    },
    valueChanged(): boolean {
      if (this.range) {
        return ![this.minValue, this.maxValue].every((item, index) => item === this.prevValue[index]);
      }
      return this.value !== this.prevValue;
    },
    // 防止值越级
    setValues(value: SliderValue): SliderValue {
      const [min, max] = [this.min, this.max];
      if (min > max) {
        console.warn('[Slider] max should be greater than min.');
        return;
      }
      // 双向滑块
      if (this.range && Array.isArray(value)) {
        let [firstValue, secondValue] = [Math.min(...value), Math.max(...value)];
        if (firstValue > max) firstValue = this.firstValue;
        if (firstValue < min) firstValue = min;
        if (secondValue < min) secondValue = this.secondValue;
        if (secondValue > max) secondValue = max;
        return [formatPrecision(firstValue, this.precision), formatPrecision(secondValue, this.precision)];
      }
      let prevValue = value as number;
      if (prevValue < min) prevValue = min;
      if (prevValue > max) prevValue = max;
      return formatPrecision(prevValue, this.precision);
    },
    // 相应button的位置
    setPosition(percent: number): void {
      let targetValue = (percent * this.rangeDiff) / 100;
      targetValue = this.min + targetValue;
      if (!this.range) {
        (this.$refs.button1 as SliderButtonType).setPosition(percent);
        return;
      }
      let button;
      if (Math.abs(this.minValue - targetValue) < Math.abs(this.maxValue - targetValue)) {
        button = this.firstValue < this.secondValue ? 'button1' : 'button2';
      } else {
        button = this.firstValue > this.secondValue ? 'button1' : 'button2';
      }
      (this.$refs[button] as SliderButtonType).setPosition(percent);
    },
    startRangeDrag(event: PointerEvent) {
      if (event.button !== 0 || event.isPrimary === false || this.rangeDrag) return;
      this.suppressTrackClick = false;
      const { width, height } = (this.$refs.slider as HTMLElement).getBoundingClientRect();
      const size = this.vertical ? height : width;
      if (!size || this.rangeDiff <= 0 || this.step <= 0) return;

      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      this.rangeDrag = {
        pointerId: event.pointerId,
        start: this.vertical ? -event.clientY : event.clientX,
        size,
        low: this.minValue,
        high: this.maxValue,
        offset: 0,
      };
    },
    moveRange(event: PointerEvent) {
      const drag = this.rangeDrag;
      if (!drag || event.pointerId !== drag.pointerId) return;
      const distance = (this.vertical ? -event.clientY : event.clientX) - drag.start;
      // 点击时允许轻微抖动，拖动后忽略浏览器合成的 click。
      if (!this.suppressTrackClick && Math.abs(distance) < 3) return;
      this.suppressTrackClick = true;

      // 相对按下时的区间计算同一个偏移量，触及边界也保持区间长度。
      const delta = Math.round(((distance / drag.size) * this.rangeDiff) / this.step) * this.step;
      const offset = formatPrecision(
        Math.max(this.min - drag.low, Math.min(this.max - drag.high, delta)),
        this.precision,
      );
      if (offset === drag.offset) return;
      drag.offset = offset;
      this.emitChange([drag.low + offset, drag.high + offset]);
    },
    endRangeDrag(event: PointerEvent) {
      const drag = this.rangeDrag;
      if (!drag || event.pointerId !== drag.pointerId) return;
      this.rangeDrag = null;
      if (
        event.type === 'pointerup'
        && drag.offset !== 0
        && (this.minValue !== drag.low || this.maxValue !== drag.high)
      ) {
        this.emitChangeEnd();
      }
    },
    renderTrack(): VNode {
      const trackClass = `${this.componentName}__track`;
      if (!this.canDragRange) return <div class={trackClass} style={this.barStyle} />;

      return (
        <div
          class={trackClass}
          style={{
            ...this.barStyle,
            cursor: this.rangeDrag ? 'grabbing' : 'grab',
            touchAction: this.vertical ? 'pan-x' : 'pan-y',
          }}
          onPointerdown={this.startRangeDrag}
          onPointermove={this.moveRange}
          onPointerup={this.endRangeDrag}
          onPointercancel={this.endRangeDrag}
          onLostpointercapture={this.endRangeDrag}
          onClick={(event: MouseEvent) => {
            if (this.suppressTrackClick) {
              event.stopPropagation();
              this.suppressTrackClick = false;
            }
          }}
        >
          <span style={{ position: 'absolute', inset: this.vertical ? '0 -8px' : '-8px 0' }} />
        </div>
      );
    },
    // 全局点击
    onSliderClick(event: MouseEvent): void {
      if (this.tDisabled || this.dragging) {
        return;
      }
      this.resetSize();
      let value = 0;
      if (this.vertical) {
        const sliderOffsetBottom = (this.$refs.slider as Element).getBoundingClientRect().bottom;
        value = ((sliderOffsetBottom - event.clientY) / this.sliderSize) * 100;
        this.setPosition(value);
      } else {
        const sliderOffsetLeft = (this.$refs.slider as Element).getBoundingClientRect().left;
        value = ((event.clientX - sliderOffsetLeft) / this.sliderSize) * 100;
        this.setPosition(value);
      }
    },
    resetSize(): void {
      if (this.$refs.slider) {
        this.sliderSize = this.$refs.slider[`client${this.vertical ? 'Height' : 'Width'}`];
      }
    },
    // 只要触发修改就要有这个方法抛出change事件
    emitChange(value: SliderValue) {
      let changeValue = value;
      if (changeValue === undefined) {
        if (this.range) {
          changeValue = [this.firstValue, this.secondValue];
        } else {
          changeValue = this.prevValue;
        }
      }
      const fixValue: SliderValue = this.setValues(changeValue);
      emitEvent<Parameters<TdSliderProps['onChange']>>(this, 'change', fixValue);
    },
    emitChangeEnd() {
      emitEvent<Parameters<TdSliderProps['onChangeEnd']>>(this, 'change-end', this.value);
    },
    getStopStyle(position: number) {
      return this.vertical ? { top: `calc(${100 - position}% - 1px)` } : { left: `${position}%` };
    },
    // mark 点击触发修改事件
    changeValue(point: number) {
      if (this.tDisabled || this.dragging) {
        return;
      }
      this.resetSize();
      const value = Number((point / this.rangeDiff) * 100);
      this.setPosition(value);
      this.emitChange(point);
    },
    renderMask(): VNode {
      if (this.markList.length) {
        return (
          <div>
            <div class={`${this.componentName}__stops`}>
              {this.markList.map((item, index) => {
                if (item.position === 0 || item.position === 100) return null;
                return (
                  <div
                    class={[`${this.componentName}__stop`, `${this.componentName}__mark-stop`]}
                    style={this.getStopStyle(item.position)}
                    key={index}
                  ></div>
                );
              })}
            </div>
            <div class={`${this.componentName}__mark`}>
              {this.markList.map((item, key) => (
                <t-slider-mark
                  mark={item.mark}
                  point={item.point}
                  key={key}
                  style={this.getStopStyle(item.position)}
                  on-change-value={this.changeValue}
                ></t-slider-mark>
              ))}
            </div>
          </div>
        );
      }
    },
    renderInputButton(): VNode {
      const {
        max, min, sliderNumberClass, range,
      } = this;
      return (
        <div
          class={[
            `${this.componentName}__input-container`,
            {
              'is-vertical': this.vertical,
            },
          ]}
        >
          {
            <t-input-number
              class={sliderNumberClass}
              value={range ? this.firstValue : this.prevValue}
              ref="input"
              step={this.step}
              onChange={(v: number) => {
                this.range ? this.emitChange([v, this.secondValue]) : this.emitChange(v);
              }}
              disabled={this.tDisabled}
              min={min}
              max={max}
              props={this.calcInputNumberProps}
            ></t-input-number>
          }
          {range && <div class={`${this.componentName}__center-line`} />}
          {range && (
            <t-input-number
              class={this.sliderNumberClass}
              value={this.secondValue}
              ref="input"
              step={this.step}
              disabled={this.tDisabled}
              onInput={(v: number) => {
                this.emitChange([this.firstValue, v]);
              }}
              min={min}
              max={max}
              props={this.calcInputNumberProps}
            ></t-input-number>
          )}
        </div>
      );
    },
  },
  render(): VNode {
    const {
      min, max, layout, disabled, vertical, range,
    } = this;
    const buttonGroup = this.inputNumberProps && this.renderInputButton();
    const masks = this.renderMask();
    return (
      <div class={this.containerClass}>
        <div
          class={this.sliderClass}
          role="slider"
          aria-valuemin={min}
          aria-valuemax={max}
          aria-orientation={layout}
          aria-disabled={disabled}
          tooltip-props={this.tooltipProps}
        >
          <div class={this.sliderRailClass} style={this.runwayStyle} onClick={this.onSliderClick} ref="slider">
            {this.renderTrack()}
            <TSliderButton
              vertical={vertical}
              value={range ? this.firstValue : this.prevValue}
              ref="button1"
              disabled={this.tDisabled}
              label={this.label}
              range={this.range}
              position="start"
              tooltip-props={this.tooltipProps}
              onInput={(v: number) => {
                range ? this.emitChange([v, this.secondValue]) : this.emitChange(v);
              }}
              onMouseup={this.emitChangeEnd}
            ></TSliderButton>
            {this.range && (
              <TSliderButton
                vertical={vertical}
                value={this.secondValue}
                ref="button2"
                disabled={this.tDisabled}
                range={this.range}
                position="end"
                label={this.label}
                onInput={(v: number) => {
                  this.emitChange([this.firstValue, v]);
                }}
                tooltip-props={this.tooltipProps}
                onMouseup={this.emitChangeEnd}
              ></TSliderButton>
            )}

            {this.showSteps && (
              <div class={`${this.componentName}__stops`}>
                {this.steps.map((item: any, key) => {
                  if (item.position === 0 || item.position === 100) return null;
                  return <div class={`${this.componentName}__stop`} key={key} style={this.getStopStyle(item)}></div>;
                })}
              </div>
            )}
            {masks}
          </div>
        </div>
        {buttonGroup}
      </div>
    );
  },
});
