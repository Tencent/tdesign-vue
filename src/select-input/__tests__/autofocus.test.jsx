import { mount } from '@vue/test-utils';
import { SelectInput } from '..';

describe('SelectInput autofocus', () => {
  it.each([false, true])('forwards autofocus to the multiple input when set to %s', (autofocus) => {
    const wrapper = mount(SelectInput, {
      propsData: {
        autofocus, allowInput: true, multiple: true, value: [],
      },
    });

    expect(wrapper.find('input').element.autofocus).toBe(autofocus);
  });

  it('allows inputProps to override autofocus', () => {
    const wrapper = mount(SelectInput, {
      propsData: {
        autofocus: true, inputProps: { autofocus: false }, allowInput: true, multiple: true, value: [],
      },
    });

    expect(wrapper.find('input').element.autofocus).toBe(false);
  });
});
