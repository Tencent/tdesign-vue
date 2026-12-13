import { mount } from '@vue/test-utils';
import { Progress } from '@/src/progress/index.ts';
import { getBackgroundColor } from '@/src/utils/helper.ts';

const wrappers = [];
const expectedGradient = 'linear-gradient( 90deg,#f00,#0ff )';

function mountProgress(color) {
  const wrapper = mount({
    render() {
      return <Progress color={color} percentage={50} theme="line" />;
    },
  });
  wrappers.push(wrapper);
  const progress = wrapper.findComponent(Progress);
  expect(progress.vm.color).toBe(color);
  return progress;
}

afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.destroy());
});

describe('Progress color arrays', () => {
  it('renders the documented gradient without changing the caller array', () => {
    const color = ['#f00', '#0ff'];
    const wrapper = mountProgress(color);

    expect(wrapper.find('.t-progress__inner').exists()).toBe(true);
    expect(color).toEqual(['#f00', '#0ff']);
    expect(wrapper.vm.barStyle.background).toBe(expectedGradient);
  });

  it('keeps a shared palette intact when two Progress components use it', () => {
    const color = ['#f00', '#0ff'];
    const first = mountProgress(color);
    const second = mountProgress(color);

    expect(first.find('.t-progress__inner').exists()).toBe(true);
    expect(second.find('.t-progress__inner').exists()).toBe(true);
    expect(color).toEqual(['#f00', '#0ff']);
    expect(first.vm.barStyle.background).toBe(expectedGradient);
    expect(second.vm.barStyle.background).toBe(expectedGradient);
  });

  it('renders a frozen documented color array', () => {
    const color = Object.freeze(['#f00', '#0ff']);
    const wrapper = mountProgress(color);

    expect(wrapper.find('.t-progress__inner').exists()).toBe(true);
    expect(color).toEqual(['#f00', '#0ff']);
    expect(wrapper.vm.barStyle.background).toBe(expectedGradient);
  });

  it.each([
    ['string', '#f00', '#f00'],
    ['object', { '100%': '#0ff', '0%': '#f00' }, 'linear-gradient(to right, #f00 0%,#0ff 100%)'],
    ['empty array', [], 'linear-gradient(  )'],
    ['explicit direction', ['45deg', '#f00', '#0ff'], 'linear-gradient( 45deg,#f00,#0ff )'],
  ])('preserves the existing %s format', (_name, color, expected) => {
    expect(getBackgroundColor(color)).toBe(expected);
  });
});
